import 'dotenv/config';
import * as Sentry from '@sentry/nestjs';
import { EnviromentStage } from '@shared/interfaces';

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment:
    process.env.SENTRY_ENVIRONMENT ?? process.env.NODE_ENV ?? 'development',
  release:
    process.env.SENTRY_RELEASE ??
    `api@${process.env.npm_package_version ?? 'unknown'}`,
  tracesSampleRate:
    process.env.NODE_ENV === EnviromentStage.PRODUCTION ? 0.1 : 1.0,
  includeServerName: false,
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
    databaseQueryData: false,
  },
  beforeSend(event) {
    delete event.user;

    if (event.request) {
      delete event.request.headers;
      delete event.request.cookies;
      delete event.request.data;
      delete event.request.query_string;
    }

    return event;
  },
});
