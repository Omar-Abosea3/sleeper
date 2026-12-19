import { Logger, NotFoundException } from "@nestjs/common";
import { AbstractEntity } from "./abstract.entity.js";
import { EntityManager, FindOptionsRelations, FindOptionsWhere, QueryDeepPartialEntity, Repository } from "typeorm";

export abstract class AbstractRepository<T extends AbstractEntity<T>> {
    protected abstract readonly logger:Logger;
    constructor(private readonly itemRepository:Repository<T> , private readonly entityManager:EntityManager){}
    async create(entity:T) : Promise<T> {
        console.log('Repository received:', entity);
    console.log('Repository properties:', Object.keys(entity));
        return this.entityManager.save(entity)
    };

    async findOne(where:FindOptionsWhere<T> , relations?:FindOptionsRelations<T>):Promise<T> {
        const entity = await this.itemRepository.findOne({where , relations});
        if(!entity){
            this.logger.warn('entity is not found with this where' , where);
            throw new NotFoundException('entity is not found');
        }
        return entity;
    };

    async findOneAndUpdate(where:FindOptionsWhere<T> , partialEntity:QueryDeepPartialEntity<T>):Promise<T> {
        const updateResult  = await this.itemRepository.update(where , partialEntity)
        if(!updateResult.affected){
            this.logger.warn('entity is not found with this where' , where);
            throw new NotFoundException('entity is not found');
        }
        return this.findOne(where);
    };

    async find(where: FindOptionsWhere<T>):Promise<T[]> {
        return this.itemRepository.findBy(where);
    };

    async findOneAndDelete(where: FindOptionsWhere<T>) {
        await this.itemRepository.delete(where);
    }
} 