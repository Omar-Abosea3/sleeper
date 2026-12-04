import { Module } from '@nestjs/common';
import { CommonService } from './common.service.js';
import { DatabaseModule } from './database/database.module.js';
import { LoggerModule } from './logger/logger.module.js';

@Module({
  providers: [CommonService],
  exports: [CommonService],
  imports: [DatabaseModule, LoggerModule],
})
export class CommonModule {}
