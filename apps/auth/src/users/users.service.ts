import { Injectable, UnauthorizedException, UnprocessableEntityException } from '@nestjs/common';
import { UserRepository } from './user.repository.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import * as bcrypt from 'bcryptjs';
import { GetUserDto } from './dto/get-user.dto.js';
import { Role, User } from '@app/common';
@Injectable()
export class UsersService {
  constructor(private readonly userRepository: UserRepository) { }
  async create(createUser: CreateUserDto) {
    await this.validateCreateUser(createUser);
    console.log(createUser);

    const user = User.from({
      email: createUser.email,
      password: await bcrypt.hash(createUser.password, 10),
      roles: createUser.roles?.map(roleDto => Role.from(roleDto))
    })
    return this.userRepository.create(user);
  }
  private async validateCreateUser(createUser: CreateUserDto) {
    try {
      await this.userRepository.findOne({ email: createUser.email });
    } catch (error) {
      return;
    }
    throw new UnprocessableEntityException('email already exist')
  }
  async verifyUser(email: string, password: string) {
    const user = await this.userRepository.findOne({ email });
    const passwordIsValid = await bcrypt.compare(password, user.password);
    if (!passwordIsValid)
      throw new UnauthorizedException('Credentials are not valid .');
    return user;
  }
  async getUser(getUser: GetUserDto) {
    return this.userRepository.findOne(getUser);
  }
}
