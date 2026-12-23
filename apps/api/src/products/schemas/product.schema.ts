import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

// --- child schema: variant ---

@Schema({ _id: false })
export class VariantEntity {
  @Prop({ required: true, unique: true })
  sku: string;

  @Prop({ type: Map, of: String, required: true })
  options: Map<string, string>;

  @Prop()
  price?: number;

  @Prop({ required: true, min: 0 })
  stock: number;
}

const VariantSchema = SchemaFactory.createForClass(VariantEntity);

// --- child schema: Tag ---

@Schema({ _id: false })
export class ProductTagEntity {
  @Prop({ required: true })
  type: string;

  @Prop({ required: true })
  label: string;
}

const ProductTagSchema = SchemaFactory.createForClass(ProductTagEntity);

// --- main schema: Product ---

@Schema({ collection: 'products', versionKey: false })
export class ProductEntity {
  @Prop({ type: String, required: true })
  _id: string;

  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  brand: string;

  @Prop({ type: String, default: null })
  promoText: string | null;

  @Prop({ required: true })
  description: string;

  @Prop({ type: [String], default: [] })
  images: string[];

  @Prop({ required: true })
  categoryId: string;

  @Prop({ required: true, min: 0 })
  price: number;

  @Prop({ type: Number, default: null })
  originalPrice: number | null;

  @Prop({ type: [ProductTagSchema], default: [] })
  tags: ProductTagEntity[];

  @Prop({ type: [VariantSchema], default: [] })
  variants: VariantEntity[];

  @Prop({ default: 0 })
  rating: number;

  @Prop({ default: 0 })
  reviewCount: number;

  @Prop({ default: 0 })
  soldCount: number;

  @Prop({ required: true })
  createdAt: Date;
}

export type ProductDocument = HydratedDocument<ProductEntity>;

export const ProductSchema = SchemaFactory.createForClass(ProductEntity);

// For the category page: the filter comes first, then the sort (see product-sort.ts), so the
// products of a category are already in order in the index. One price index serves both
// directions, since MongoDB can also read it backwards. A filter on categoryId alone can use
// any of the three.
ProductSchema.index({ categoryId: 1, soldCount: -1, _id: 1 });
ProductSchema.index({ categoryId: 1, price: 1, _id: 1 });
ProductSchema.index({ categoryId: 1, createdAt: -1, _id: 1 });
