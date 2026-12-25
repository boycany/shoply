import { Controller, Get, Query } from '@nestjs/common';

import type { HomeSection, Locale } from '@shoply/shared-types';

import { ParseLocalePipe } from '../localization/parse-locale.pipe.js';
import { HomeService } from './home.service.js';

@Controller('home')
export class HomeController {
  constructor(private readonly homeService: HomeService) {}

  @Get()
  getSections(@Query('locale', ParseLocalePipe) locale: Locale): Promise<HomeSection[]> {
    return this.homeService.getSections(locale);
  }
}
