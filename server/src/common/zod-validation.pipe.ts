import { Injectable, PipeTransform } from '@nestjs/common';
import { ZodType } from 'zod';
import { GraphQLError } from 'graphql';


@Injectable()
export class ZodValidationPipe implements PipeTransform {
  constructor(private readonly schema: ZodType) { }
  transform(value: unknown) {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      throw new GraphQLError('Invalid input', {
        extensions: {
          code: 'BAD_USER_INPUT',
          fields: result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
        },
      });
    }
    return result.data;
  }
}