import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

import { LocalizedText, LocalizedTextSchema } from '../../localization/localized-text.schema.js';

@Schema({ collection: 'categories', versionKey: false })
export class CategoryEntity {
  @Prop({ type: String, required: true })
  _id: string;

  @Prop({ type: LocalizedTextSchema, required: true })
  name: LocalizedText;

  @Prop({ type: String, default: null, index: true })
  parentId: string | null;

  @Prop({ type: [String], default: [], index: true })
  ancestors: string[];
}

/** 一筆從資料庫查出來、帶有 Mongoose 功能（例如 .save()）的文件型別。 */
export type CategoryDocument = HydratedDocument<CategoryEntity>;

/** 從 class 產生真正的 Mongoose schema */
export const CategorySchema = SchemaFactory.createForClass(CategoryEntity);
