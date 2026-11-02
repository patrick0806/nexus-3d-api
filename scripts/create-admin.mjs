import 'dotenv/config';
import readline from 'node:readline/promises';
import { promisify } from 'node:util';
import { randomBytes, scrypt as scryptCallback } from 'node:crypto';
import pg from 'pg';

const { Pool } = pg;
const scrypt = promisify(scryptCallback);

const passwordHashParameters = {
  logN: 17,
  r: 8,
  p: 1,
  keyLength: 32,
  saltLength: 16,
};

function encodeBase64(buffer) {
  return buffer.toString('base64').replace(/=+$/, '');
}

async function hashSecret(secretValue) {
  const normalizedSecret = Buffer.from(secretValue.normalize('NFKC'), 'utf8');
  const { logN, r, p, keyLength, saltLength } = passwordHashParameters;
  const salt = randomBytes(saltLength);
  const key = await scrypt(normalizedSecret, salt, keyLength, {
    N: 2 ** logN,
    r,
    p,
    maxmem: 256 * 2 ** logN * r + 1024 * 1024,
  });

  return `$scrypt$ln=${logN},r=${r},p=${p}$${encodeBase64(salt)}$${encodeBase64(key)}`;
}

function requiredEnvironment(name) {
  const value = process.env[name];
  if (!value?.trim()) {
    throw new Error(`A variável ${name} é obrigatória.`);
  }
  return value;
}

async function promptHidden(prompt) {
  const input = process.stdin;
  const output = process.stdout;
  const wasRaw = input.isRaw;

  return new Promise((resolve, reject) => {
    let value = '';

    const cleanup = () => {
      input.removeListener('data', onData);
      if (input.isTTY) {
        input.setRawMode(wasRaw ?? false);
      }
      output.write('\n');
    };

    const onData = (chunk) => {
      const character = chunk.toString('utf8');

      if (character === '\u0003') {
        cleanup();
        reject(new Error('Operação cancelada.'));
        return;
      }
      if (character === '\r' || character === '\n') {
        cleanup();
        resolve(value);
        return;
      }
      if (character === '\u007f' || character === '\b') {
        value = value.slice(0, -1);
        return;
      }
      value += character;
    };

    output.write(prompt);
    if (input.isTTY) {
      input.setRawMode(true);
    }
    input.resume();
    input.on('data', onData);
  });
}

async function readAdminInput() {
  const hasEnvironmentInput =
    process.env.ADMIN_NAME ||
    process.env.ADMIN_EMAIL ||
    process.env.ADMIN_PASSWORD;
  const hasCompleteEnvironmentInput =
    process.env.ADMIN_NAME &&
    process.env.ADMIN_EMAIL &&
    process.env.ADMIN_PASSWORD;

  if (hasEnvironmentInput && !hasCompleteEnvironmentInput) {
    throw new Error(
      'Informe ADMIN_NAME, ADMIN_EMAIL e ADMIN_PASSWORD juntos, ou não informe nenhum deles.',
    );
  }

  if (hasCompleteEnvironmentInput) {
    return {
      name: requiredEnvironment('ADMIN_NAME').trim(),
      email: requiredEnvironment('ADMIN_EMAIL').trim().toLowerCase(),
      secret: requiredEnvironment('ADMIN_PASSWORD'),
    };
  }

  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw new Error(
      'Execute o comando em um terminal interativo ou informe ADMIN_NAME, ADMIN_EMAIL e ADMIN_PASSWORD.',
    );
  }

  const prompts = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const name = (await prompts.question('Nome do administrador: ')).trim();
  const email = (await prompts.question('E-mail do administrador: '))
    .trim()
    .toLowerCase();
  prompts.close();

  const secret = await promptHidden('Senha do administrador: ');
  const confirmation = await promptHidden('Confirme a senha: ');
  if (secret !== confirmation) {
    throw new Error('As senhas não conferem.');
  }

  return { name, email, secret };
}

async function createAdmin() {
  const { name, email, secret } = await readAdminInput();

  if (name.length < 3 || name.length > 100) {
    throw new Error('ADMIN_NAME deve ter entre 3 e 100 caracteres.');
  }
  if (secret.length < 8 || secret.length > 100) {
    throw new Error('ADMIN_PASSWORD deve ter entre 8 e 100 caracteres.');
  }

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    await client.query(
      `SELECT pg_advisory_xact_lock(hashtext('nexus3d:create-first-admin'))`,
    );

    const adminResult = await client.query(
      `SELECT 1 FROM users WHERE role = 'ADMIN' LIMIT 1 FOR UPDATE`,
    );
    if (adminResult.rowCount > 0) {
      throw new Error(
        'Já existe um administrador. Este script cria somente o primeiro admin.',
      );
    }

    const userResult = await client.query(
      'SELECT 1 FROM users WHERE email = $1 LIMIT 1',
      [email],
    );
    if (userResult.rowCount > 0) {
      throw new Error(`O e-mail ${email} já está cadastrado.`);
    }

    const secretHash = await hashSecret(secret);
    await client.query(
      `INSERT INTO users
         (name, email, email_verified, password, is_active, role)
       VALUES ($1, $2, true, $3, true, 'ADMIN')`,
      [name, email, secretHash],
    );

    await client.query('COMMIT');
    console.log(`Administrador criado com sucesso: ${email}`);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

createAdmin().catch((error) => {
  console.error(`Falha ao criar o administrador: ${error.message}`);
  process.exitCode = 1;
});
