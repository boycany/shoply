import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FlattenMaps, Model, PipelineStage } from 'mongoose';

import type { Page, SortOption } from '@shoply/shared-types';

import { CategoriesService } from '../categories/categories.service.js';
import { buildProductFilter } from './product-filter.js';
import type { ProductQuery } from './product-query.js';
import { buildRelevanceScore, buildSearchTerms } from './product-search.js';
import { buildProductSort } from './product-sort.js';
import { ProductEntity } from './schemas/product.schema.js';

export type LeanProduct = FlattenMaps<ProductEntity>;

export interface TopProductsQuery {
  sort: SortOption;
  /** null for the whole shop. */
  categoryId: string | null;
  limit: number;
}

@Injectable()
export class ProductsService {
  constructor(
    @InjectModel(ProductEntity.name)
    private readonly productModel: Model<ProductEntity>,
    private readonly categoriesService: CategoriesService,
  ) {}

  findById(id: string): Promise<LeanProduct | null> {
    return this.productModel.findById(id).lean<LeanProduct>().exec();
  }

  /** The products with these IDs, in no particular order; IDs that do not exist are left out. */
  findByIds(ids: string[]): Promise<LeanProduct[]> {
    return this.productModel
      .find({ _id: { $in: ids } })
      .lean<LeanProduct[]>()
      .exec();
  }

  /** The products with these IDs, in this order; IDs that do not exist are left out. */
  async findInOrder(ids: string[]): Promise<LeanProduct[]> {
    // MongoDB answers $in in whatever order it finds the documents.
    const products = new Map((await this.findByIds(ids)).map((product) => [product._id, product]));
    return ids.flatMap((id) => products.get(id) ?? []);
  }

  /** The first products of a list, for a row on the home page. Without a count, unlike findPage. */
  async findTop({ sort, categoryId, limit }: TopProductsQuery): Promise<LeanProduct[]> {
    const categoryIds =
      categoryId === null
        ? null
        : await this.categoriesService.findSelfAndDescendantIds(categoryId);
    return this.productModel
      .find(buildProductFilter({ categoryIds, terms: [] }))
      .sort(buildProductSort(sort))
      .limit(limit)
      .lean<LeanProduct[]>()
      .exec();
  }

  /** One page of the products that match the query, and how many match in total. */
  async findPage(query: ProductQuery): Promise<Page<LeanProduct>> {
    const { q, categoryId, sort, page, pageSize } = query;

    const categoryIds =
      categoryId === null
        ? null
        : await this.categoriesService.findSelfAndDescendantIds(categoryId);
    if (categoryIds?.length === 0) {
      // The category does not exist, so no product can match.
      return { items: [], total: 0, page, pageSize };
    }

    const terms = q === null ? [] : buildSearchTerms(q, await this.categoriesService.findAll());
    const filter = buildProductFilter({ categoryIds, terms });

    const pipeline: PipelineStage[] = [{ $match: filter }];
    if (sort === 'relevance' && terms.length > 0) {
      pipeline.push(
        { $addFields: { score: buildRelevanceScore(terms) } },
        { $sort: { score: -1, ...buildProductSort(sort) } },
      );
    } else {
      // Without a computed field in front, the sort can use an index.
      pipeline.push({ $sort: buildProductSort(sort) });
    }
    pipeline.push({ $skip: (page - 1) * pageSize }, { $limit: pageSize });

    // Two queries side by side rather than one $facet: stages inside $facet cannot use an index.
    const [items, total] = await Promise.all([
      this.productModel.aggregate<LeanProduct>(pipeline).exec(),
      this.productModel.countDocuments(filter).exec(),
    ]);
    return { items, total, page, pageSize };
  }
}
