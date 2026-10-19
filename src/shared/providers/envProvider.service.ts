import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { EnviromentVariables } from "@shared/interfaces";

@Injectable()
export class EnvProviderService {
    private dbVariables: {
        dbHost: string;
        dbPort: number;
        dbUser: string;
        dbPassword: string;
        dbName: string;
    }
    private jwtVariables: {
        jwtSecret: string;
        jwtExpiration: string;
        refreshTokenExpiration: string;
    }
    private env: string;
    private port: number;
    private s3: {
        region: string,
        accessKey: string,
        secretKey: string,
        buket: string,
        publicUrl: string,
        presignedUrlTtl: number
    }
    private mercadoPago: {
        accessToken: string,
        publicKey: string,
        baseURL: string,
        webhookSecret: string,
    }

    constructor(private configService: ConfigService<EnviromentVariables>) {
        this.dbVariables = {
            dbHost: this.configService.get('DATABASE_HOST', { infer: true }),
            dbPort: this.configService.get<number>('DATABASE_PORT', { infer: true }),
            dbUser: this.configService.get('DATABASE_USER', { infer: true }),
            dbPassword: this.configService.get('DATABASE_PASSWORD', { infer: true }),
            dbName: this.configService.get('DATABASE_NAME', { infer: true }),
        }
        this.jwtVariables = {
            jwtSecret: this.configService.get('JWT_SECRET', { infer: true }),
            jwtExpiration: this.configService.get('JWT_EXPIRATION', { infer: true }),
            refreshTokenExpiration: this.configService.get('REFRESH_TOKEN_EXPIRATION', { infer: true }),
        }

        this.s3 = {
            region: this.configService.get('AWS_REGION', { infer: true }),
            accessKey: this.configService.get('AWS_ACCESS_KEY_ID', { infer: true }),
            secretKey: this.configService.get('AWS_SECRET_ACCESS_KEY', { infer: true }),
            buket: this.configService.get('AWS_S3_BUCKET', { infer: true }),
            publicUrl: this.configService.get('AWS_S3_PUBLIC_BASE_URL', { infer: true }),
            presignedUrlTtl: this.configService.get('AWS_S3_PRESIGNED_URL_EXPIRES_SECONDS', { infer: true })
        }
        this.mercadoPago = {
            accessToken: this.configService.get('MERCADO_PAGO_ACCESS_TOKEN', { infer: true }),
            publicKey: this.configService.get('MERCADO_PAGO_PUBLIC_KEY', { infer: true }),
            webhookSecret: this.configService.get('MERCADO_PAGO_WEBHOOK_SECRET', { infer: true }),
            baseURL: this.configService.get('MERCADO_PAGO_BASE_URL', { infer: true })
        }
        this.env = this.configService.get('NODE_ENV');
        this.port = this.configService.get('PORT');
    }

    getDatabaseVariables() {
        return this.dbVariables;
    }

    getJwtVariables() {
        return this.jwtVariables;
    }

    getEnv() {
        return this.env;
    }

    getPort() {
        return this.port;
    }

    getAppUrl() {
        return this.configService.get('APP_URL', { infer: true });
    }

    getS3() {
        return this.s3;
    }

    getMercadoPago() {
        return this.mercadoPago;
    }
}