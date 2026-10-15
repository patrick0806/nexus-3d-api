import { HttpStatus } from '@nestjs/common';

export class ValidationException {
    name: string;
    message: string;
    status: number;
    error: string;
    fields: Array<{
        name: string;
        reason: string;
    }>;

    constructor(issues: any) {
        this.fields = issues.map((issue) => ({
            name: issue.path?.map((segment) => String(segment)).join('.') || 'body',
            reason: issue.message,
        }));
        this.name = 'ValidationException';
        this.error = 'Invalid params';
        this.message = 'Invalid params send in request';
        this.status = HttpStatus.BAD_REQUEST;
    }
}
