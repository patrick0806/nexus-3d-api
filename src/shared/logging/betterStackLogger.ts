import { ConsoleLogger, type LoggerService } from '@nestjs/common';
import { Logtail } from '@logtail/node';

type LogContext = Record<string, unknown>;

function normalizeMessage(message: unknown): {
  message: string;
  context: LogContext;
} {
  if (typeof message === 'string') {
    return { message, context: {} };
  }

  try {
    return {
      message: JSON.stringify(message),
      context:
        typeof message === 'object' && message !== null
          ? (message as LogContext)
          : {},
    };
  } catch {
    return { message: String(message), context: {} };
  }
}

export class BetterStackLogger extends ConsoleLogger implements LoggerService {
  private readonly logtail?: Logtail;

  constructor() {
    super();

    const sourceToken = process.env.BETTER_STACK_SOURCE_TOKEN;
    const endpoint = process.env.BETTER_STACK_INGESTING_HOST;

    if (sourceToken && endpoint) {
      this.logtail = new Logtail(sourceToken, {
        endpoint,
        sendLogsToConsoleOutput: false,
        sendLogsToBetterStack: true,
        ignoreExceptions: true,
        batchInterval: 2_000,
        retryCount: 3,
        captureStackContext: false,
      });
    }
  }

  override log(message: unknown, context?: string): void {
    super.log(message, context);
    this.send('info', message, { context });
  }

  override error(message: unknown, stack?: string, context?: string): void {
    super.error(message, stack, context);
    this.send('error', message, { context, stack });
  }

  override warn(message: unknown, context?: string): void {
    super.warn(message, context);
    this.send('warn', message, { context });
  }

  override debug(message: unknown, context?: string): void {
    super.debug(message, context);
    this.send('debug', message, { context });
  }

  override verbose(message: unknown, context?: string): void {
    super.verbose(message, context);
    this.send('debug', message, { context });
  }

  override fatal(message: unknown, context?: string): void {
    super.fatal(message, context);
    this.send('error', message, { context });
  }

  private send(
    level: 'debug' | 'info' | 'warn' | 'error',
    message: unknown,
    metadata: LogContext,
  ): void {
    if (!this.logtail) return;

    const normalized = normalizeMessage(message);
    const context = Object.fromEntries(
      Object.entries({ ...normalized.context, ...metadata }).filter(
        ([, value]) => value !== undefined,
      ),
    );

    void this.logtail
      .log(normalized.message, level, context)
      .catch(() => undefined);
  }
}
