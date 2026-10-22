import { Injectable } from "@nestjs/common";
import {
    DeleteObjectCommand,
    PutObjectCommand,
    S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { EnvProviderService } from "./envProvider.service";

export type CreateImageUploadUrlInput = {
    key: string;
    contentType: string;
};

export type CreateImageUploadUrlOutput = {
    key: string;
    uploadUrl: string;
    expiresIn: number;
    fileUrl: string | null;
};

@Injectable()
export class ImageProviderService {
    private client: S3Client;
    private s3: {
        region: string,
        accessKey: string,
        secretKey: string,
        buket: string,
        publicUrl: string,
        presignedUrlTtl: number
    }

    constructor(
        private env: EnvProviderService
    ) {
        this.s3 = env.getS3()
        const credentials = {
            accessKeyId: this.s3.accessKey,
            secretAccessKey: this.s3.secretKey
        }

        this.client = new S3Client({
            region: this.s3.region,
            credentials,
            requestChecksumCalculation: 'WHEN_REQUIRED'
        })
    }

    async createUploadUrl({ key, contentType }: CreateImageUploadUrlInput): Promise<CreateImageUploadUrlOutput> {
        const expiresIn = this.s3.presignedUrlTtl;
        const command = new PutObjectCommand({
            Bucket: this.s3.buket,
            Key: key,
            ContentType: contentType
        })
        const uploadUrl = await getSignedUrl(this.client, command, { expiresIn })
        return {
            key,
            uploadUrl,
            expiresIn,
            fileUrl: `${this.s3.publicUrl.replace(/\/$/, '')}/${key}`
        }
    }

    async deleteObject(key: string): Promise<void> {
        await this.client.send(
            new DeleteObjectCommand({
                Bucket: this.s3.buket,
                Key: key
            })
        )
    }
}