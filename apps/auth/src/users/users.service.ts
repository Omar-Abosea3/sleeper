import { Injectable, UnauthorizedException, UnprocessableEntityException } from '@nestjs/common';
import { UserRepository } from './user.repository.js';
import { CreateUserDTO } from './dto/create-user.dto.js';
import * as bcrypt from 'bcryptjs';
import { GetUserDto } from './dto/get-user.dto.js';
@Injectable()
export class UsersService {
  constructor(private readonly userRepository: UserRepository) {}
  async create(createUserDTO: CreateUserDTO) {
    await this.validateCreateUserDto(createUserDTO);
    return this.userRepository.create({
      ...createUserDTO,
      password: await bcrypt.hash(createUserDTO.password, 10),
    });
  }
  private async validateCreateUserDto(createUserDto:CreateUserDTO) {
    try {
        await this.userRepository.findOne({email:createUserDto.email});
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
  async getUser(getUserDto: GetUserDto) {
    return this.userRepository.findOne(getUserDto);
  }
}
