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
        this.env = this.configService.get('NODE_ENV');
        this.port = this.configService.get('PORT');
        //console.log('EnvProviderService initialized with env:', this.env, 'and port:', this.port);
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
}