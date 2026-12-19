import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

type EntityModels = Parameters<typeof TypeOrmModule.forFeature>[0];
@Module({
    imports: [TypeOrmModule.forRootAsync({
        useFactory: (configService: ConfigService) => ({
            type: "mysql",
            host: configService.getOrThrow<string>('MYSQL_HOST'),
            port: Number(configService.getOrThrow<string>('MYSQL_PORT')),
            database: configService.getOrThrow<string>('MYSQL_DATABASE'),
            username: configService.getOrThrow<string>('MYSQL_USERNAME'),
            password: configService.getOrThrow<string>('MYSQL_PASSWORD'),
            synchronize: configService.getOrThrow<string>('MYSQL_SYNCHRONIZE') === 'true',
            autoLoadEntities: true,
            extra: {
                allowPublicKeyRetrieval: true,
            },
        }),
        inject: [ConfigService]
    })]
})
export class DatabaseModule {
    static forFeature(models: EntityModels) {
        return TypeOrmModule.forFeature(models);
    }
}
