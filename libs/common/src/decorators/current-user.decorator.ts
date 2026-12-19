import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { User } from '../entities/user.entity.js';

const getCurrentUser = (context: ExecutionContext): User => {
  return context.switchToHttp().getRequest().user;
};

export const CurrentUser = createParamDecorator(
  (data: never, context: ExecutionContext) => getCurrentUser(context),
);
