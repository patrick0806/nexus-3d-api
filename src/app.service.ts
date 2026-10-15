import { Injectable } from '@nestjs/common';
import { UserRepository } from '@shared/repository/user.repository';

@Injectable()
export class AppService {
  constructor(private readonly userRepository: UserRepository) { }
  getHello(): string {
    this.userRepository.findAll().then(users => {
      console.log(users);
    });
    return 'Hello World!';
  }
}
