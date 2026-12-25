import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema } from 'mongoose';

import { SORT_OPTIONS, type SortOption } from '@shoply/shared-types';

import { LocalizedText, LocalizedTextSchema } from '../../localization/localized-text.schema.js';

/** The _id of the only document in the collection. */
export const HOME_PAGE_ID = 'home';

// --- parts of several sections ---

@Schema({ _id: false })
export class HomeLinkEntity {
  @Prop({ type: LocalizedTextSchema, required: true })
  label: LocalizedText;

  @Prop({ type: String, required: true, enum: ['category', 'product'] })
  target: 'category' | 'product';

  @Prop({ required: true })
  targetId: string;
}

const HomeLinkSchema = SchemaFactory.createForClass(HomeLinkEntity);

@Schema()
export class CarouselSlideEntity {
  @Prop({ type: String, required: true })
  _id: string;

  @Prop({ type: LocalizedTextSchema, required: true })
  title: LocalizedText;

  @Prop({ type: LocalizedTextSchema, required: true })
  text: LocalizedText;

  @Prop({ required: true })
  imageUrl: string;

  @Prop({ type: HomeLinkSchema, required: true })
  link: HomeLinkEntity;
}

const CarouselSlideSchema = SchemaFactory.createForClass(CarouselSlideEntity);

// --- one class per type of section ---
// `_id` and `type` have no @Prop here: they come from HomeSectionBase, which Mongoose merges into
// each of these schemas. Declaring them only tells TypeScript.

@Schema()
export class CarouselSectionEntity {
  _id: string;
  type: 'carousel';

  @Prop({ type: [CarouselSlideSchema], required: true })
  slides: CarouselSlideEntity[];
}

@Schema()
export class ProductRowSectionEntity {
  _id: string;
  type: 'product-row';

  @Prop({ type: LocalizedTextSchema, required: true })
  title: LocalizedText;

  // Not a list of products but how to find them, so the row stays up to date by itself.

  @Prop({ type: String, required: true, enum: SORT_OPTIONS })
  sort: SortOption;

  /** null for the whole shop. */
  @Prop({ type: String, default: null })
  categoryId: string | null;

  @Prop({ required: true, min: 1 })
  limit: number;
}

@Schema()
export class PromoSectionEntity {
  _id: string;
  type: 'promo';

  @Prop({ type: LocalizedTextSchema, required: true })
  title: LocalizedText;

  @Prop({ type: LocalizedTextSchema, required: true })
  text: LocalizedText;

  @Prop({ required: true })
  imageUrl: string;

  @Prop({ type: HomeLinkSchema, required: true })
  link: HomeLinkEntity;
}

/** For the sections that only have a title: the frontend gets their products elsewhere. */
@Schema()
export class TitleOnlySectionEntity {
  _id: string;
  type: 'recently-viewed' | 'recommendations';

  @Prop({ type: LocalizedTextSchema, required: true })
  title: LocalizedText;
}

export type HomeSectionEntity =
  CarouselSectionEntity | ProductRowSectionEntity | PromoSectionEntity | TitleOnlySectionEntity;

const SECTION_SCHEMAS: Record<HomeSectionEntity['type'], MongooseSchema> = {
  carousel: SchemaFactory.createForClass(CarouselSectionEntity),
  'product-row': SchemaFactory.createForClass(ProductRowSectionEntity),
  promo: SchemaFactory.createForClass(PromoSectionEntity),
  'recently-viewed': SchemaFactory.createForClass(TitleOnlySectionEntity),
  recommendations: SchemaFactory.createForClass(TitleOnlySectionEntity),
};

/** What every section has. `type` decides which of the schemas above checks the rest. */
@Schema({ discriminatorKey: 'type' })
class HomeSectionBase {
  @Prop({ type: String, required: true })
  _id: string;

  @Prop({ type: String, required: true, enum: Object.keys(SECTION_SCHEMAS) })
  type: string;
}

const HomeSectionSchema = SchemaFactory.createForClass(HomeSectionBase);

// --- main schema: the home page ---

/**
 * The whole home page in one document: its sections are always read together, and changing their
 * order is a single write. See ADR 0022.
 */
@Schema({ collection: 'pages', versionKey: false })
export class HomePageEntity {
  @Prop({ type: String, required: true })
  _id: string;

  /** In the order they are shown. */
  @Prop({ type: [HomeSectionSchema], required: true })
  sections: HomeSectionEntity[];
}

export const HomePageSchema = SchemaFactory.createForClass(HomePageEntity);

const sections = HomePageSchema.path<MongooseSchema.Types.DocumentArray>('sections');
for (const [type, schema] of Object.entries(SECTION_SCHEMAS)) {
  sections.discriminator(type, schema);
}
