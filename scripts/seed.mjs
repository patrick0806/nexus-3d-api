import 'dotenv/config';
import pg from 'pg';

const { Pool } = pg;

// URLs externas usadas somente como placeholder visual durante o desenvolvimento.
// Nenhuma imagem é baixada ou enviada para o storage/S3 pelo seed.
const imageUrls = [
  'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1618005198919-d3d4b5a92ead?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1614728263952-84ea256f9679?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1633412802994-5c058f151b66?auto=format&fit=crop&w=1200&q=80',
];

const categories = [
  { name: 'Impressão 3D', slug: 'impressao-3d' },
  { name: 'Decoração 3D', slug: 'decoracao-3d' },
  { name: 'Miniaturas e Colecionáveis', slug: 'miniaturas-colecionaveis' },
  { name: 'Acessórios 3D', slug: 'acessorios-3d' },
  { name: 'Arquivos para Impressão', slug: 'arquivos-para-impressao' },
];

const products = [
  ['Suporte Modular para Headset', 'suporte-modular-headset', 'SUP-3D-001', 1, 89.9, 24, 'acessorios-3d'],
  ['Vaso Geométrico Low Poly', 'vaso-geometrico-low-poly', 'DEC-3D-002', 2, 64.9, 18, 'decoracao-3d'],
  ['Miniatura de Dragão Articulado', 'miniatura-dragao-articulado', 'MIN-3D-003', 3, 119.9, 12, 'miniaturas-colecionaveis'],
  ['Organizador de Cabos Hexagonal', 'organizador-cabos-hexagonal', 'ORG-3D-004', 4, 39.9, 42, 'acessorios-3d'],
  ['Luminária Lunar de Mesa', 'luminaria-lunar-mesa', 'LUM-3D-005', 5, 149.9, 9, 'decoracao-3d'],
  ['Kit de Engrenagens Educacionais', 'kit-engrenagens-educacionais', 'KIT-3D-006', 1, 74.9, 30, 'impressao-3d'],
  ['Busto Art Déco para Decoração', 'busto-art-deco-decoracao', 'DEC-3D-007', 2, 179.9, 7, 'decoracao-3d'],
  ['Miniatura de Robô Explorador', 'miniatura-robo-explorador', 'MIN-3D-008', 3, 99.9, 16, 'miniaturas-colecionaveis'],
  ['Suporte para Controle Gamer', 'suporte-controle-gamer', 'SUP-3D-009', 4, 54.9, 25, 'acessorios-3d'],
  ['Estatueta de Astronauta', 'estatueta-astronauta', 'MIN-3D-010', 5, 129.9, 11, 'miniaturas-colecionaveis'],
  ['Cachorro Abstrato em PLA', 'cachorro-abstrato-pla', 'DEC-3D-011', 1, 84.9, 14, 'decoracao-3d'],
  ['Porta-vasos Vertical Modular', 'porta-vasos-vertical-modular', 'DEC-3D-012', 2, 109.9, 20, 'decoracao-3d'],
  ['Miniatura de Nave Espacial', 'miniatura-nave-espacial', 'MIN-3D-013', 3, 139.9, 8, 'miniaturas-colecionaveis'],
  ['Base Giratória para Miniaturas', 'base-giratoria-miniaturas', 'SUP-3D-014', 4, 69.9, 13, 'acessorios-3d'],
  ['Quebra-cabeça Mecânico 3D', 'quebra-cabeca-mecanico-3d', 'KIT-3D-015', 5, 94.9, 21, 'impressao-3d'],
  ['Mapa Topográfico Decorativo', 'mapa-topografico-decorativo', 'DEC-3D-016', 1, 159.9, 6, 'decoracao-3d'],
  ['Fidget Spinner Paramétrico', 'fidget-spinner-parametrico', 'KIT-3D-017', 2, 29.9, 55, 'impressao-3d'],
  ['Troféu Personalizável 3D', 'trofeu-personalizavel-3d', 'DEC-3D-018', 3, 124.9, 10, 'impressao-3d'],
  ['Porta-cartões Minimalista', 'porta-cartoes-minimalista', 'SUP-3D-019', 4, 44.9, 36, 'acessorios-3d'],
  ['Arquivo STL de Dragão Modular', 'arquivo-stl-dragao-modular', 'ARQ-3D-020', 5, 24.9, 999, 'arquivos-para-impressao'],
];

const descriptions = [
  'Produto demonstrativo para testes do catálogo de produtos 3D, com acabamento moderno e design paramétrico.',
  'Modelo pensado para prototipagem e decoração, ideal para validar filtros, paginação e detalhes do produto.',
  'Peça 3D com visual marcante, criada para compor uma vitrine de produtos e cenários de teste realistas.',
];

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function seed() {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const categoryIds = new Map();
    for (const category of categories) {
      const result = await client.query(
        `INSERT INTO categories (name, slug, is_active)
         VALUES ($1, $2, true)
         ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, is_active = true
         RETURNING id`,
        [category.name, category.slug],
      );
      categoryIds.set(category.slug, result.rows[0].id);
    }

    for (const [index, product] of products.entries()) {
      const [name, slug, sku, imageIndex, price, stock, categorySlug] = product;
      const description = descriptions[index % descriptions.length];
      const productResult = await client.query(
        `INSERT INTO products (name, description, slug, sku, status)
         VALUES ($1, $2, $3, $4, 'ACTIVE')
         ON CONFLICT (slug) DO UPDATE SET
           name = EXCLUDED.name,
           description = EXCLUDED.description,
           sku = EXCLUDED.sku,
           status = 'ACTIVE',
           updated_at = now()
         RETURNING id`,
        [name, description, slug, sku],
      );
      const productId = productResult.rows[0].id;

      const variantResult = await client.query(
        `INSERT INTO product_variants
           (product_id, name, description, sku, price, status, stock, discount, attributes)
         VALUES ($1, $2, $3, $4, $5, 'ACTIVE', $6, 0, $7::jsonb)
         ON CONFLICT (sku) DO UPDATE SET
           product_id = EXCLUDED.product_id,
           name = EXCLUDED.name,
           description = EXCLUDED.description,
           price = EXCLUDED.price,
           status = 'ACTIVE',
           stock = EXCLUDED.stock,
           attributes = EXCLUDED.attributes,
           updated_at = now()
         RETURNING id`,
        [
          productId,
          'Edição padrão',
          `Variação padrão do produto ${name}.`,
          `${sku}-STD`,
          price,
          stock,
          JSON.stringify({ material: 'PLA', color: index % 2 ? 'Preto' : 'Branco', finish: 'fosco' }),
        ],
      );
      const variantId = variantResult.rows[0].id;

      await client.query(
        `INSERT INTO product_categories (product_id, category_id)
         VALUES ($1, $2)
         ON CONFLICT (product_id, category_id) DO NOTHING`,
        [productId, categoryIds.get(categorySlug)],
      );

      const imageUrl = `${imageUrls[imageIndex - 1]}&seed=${index + 1}`;
      await client.query(
        `INSERT INTO product_images (product_id, variant_id, url, key, alt_text, position)
         VALUES ($1, $2, $3, $4, $5, 0)
         ON CONFLICT (url) DO NOTHING`,
        [productId, variantId, imageUrl, `seed/products/${slug}.jpg`, `Imagem ilustrativa de ${name}`],
      );
    }

    await client.query('COMMIT');
    console.log(`Seed concluído: ${categories.length} categorias e ${products.length} produtos.`);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((error) => {
  console.error('Falha ao executar o seed:', error);
  process.exitCode = 1;
});
