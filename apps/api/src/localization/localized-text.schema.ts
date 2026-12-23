import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

import type { Locale } from '@shoply/shared-types';

/**
 * One piece of text in every language, stored inside the document it belongs to. Both are
 * required, so nothing ever has to fall back to the other language. See ADR 0016.
 *
 * `implements` makes TypeScript complain here when a language is added to LOCALES.
 */
@Schema({ _id: false })
export class LocalizedText implements Record<Locale, string> {
  @Prop({ required: true })
  'zh-Hant': string;

  @Prop({ required: true })
  en: string;
}

export const LocalizedTextSchema = SchemaFactory.createForClass(LocalizedText);
