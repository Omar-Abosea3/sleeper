import { PrimaryGeneratedColumn } from "typeorm";

export class AbstractEntity<T> {
    @PrimaryGeneratedColumn()
    id:number;

    static from<T extends AbstractEntity<T>>(
        this: new () => T,
        data: Partial<T>,
    ): T {
        return Object.assign(new this(), data);
    }
}
