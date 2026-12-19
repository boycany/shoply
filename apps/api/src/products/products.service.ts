import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FlattenMaps, Model } from 'mongoose';

import { ProductEntity } from './schemas/product.schema.js';

export type LeanProduct = FlattenMaps<ProductEntity>;

@Injectable()
export class ProductsService {
  constructor(
    @InjectModel(ProductEntity.name)
    private readonly productModel: Model<ProductEntity>,
  ) {}

  findById(id: string): Promise<LeanProduct | null> {
    return this.productModel.findById(id).lean<LeanProduct>().exec();
  }
}
