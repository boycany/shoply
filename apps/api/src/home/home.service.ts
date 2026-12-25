import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import type { HomeSection, Locale } from '@shoply/shared-types';

import { ProductsService, type LeanProduct } from '../products/products.service.js';
import { toHomeSection } from './home.mapper.js';
import {
  HOME_PAGE_ID,
  HomePageEntity,
  type HomeSectionEntity,
} from './schemas/home-page.schema.js';

@Injectable()
export class HomeService {
  constructor(
    @InjectModel(HomePageEntity.name)
    private readonly homePageModel: Model<HomePageEntity>,
    private readonly productsService: ProductsService,
  ) {}

  /** The sections in order, with the products of the rows as they are now. */
  async getSections(locale: Locale): Promise<HomeSection[]> {
    const page = await this.homePageModel.findById(HOME_PAGE_ID).lean<HomePageEntity>().exec();
    if (!page) {
      // Answered with a 500, and logged: the shop is not set up. An empty page would hide that.
      throw new Error('There is no home page in the database. Run "npm run seed".');
    }

    // All rows at the same time; Promise.all keeps the order of the sections.
    const sections = await Promise.all(
      page.sections.map(async (section) => ({
        section,
        products: await this.findProducts(section),
      })),
    );
    return sections
      .filter(({ section, products }) => section.type !== 'product-row' || products.length > 0)
      .map(({ section, products }) => toHomeSection(section, products, locale));
  }

  private async findProducts(section: HomeSectionEntity): Promise<LeanProduct[]> {
    if (section.type !== 'product-row') {
      return [];
    }
    const { sort, categoryId, limit } = section;
    return this.productsService.findTop({ sort, categoryId, limit });
  }
}
