import { InputType, Field } from '@nestjs/graphql';
import { Status } from '../../../generated/prisma/client';

@InputType()
export class CreateApplicationInput {
  @Field()
  companyName!: string;

  @Field({ nullable: true })
  companyUrl?: string;

  @Field()
  jobRole!: string;

  @Field(() => Status, { nullable: true })
  status?: Status;

  @Field({ nullable: true })
  notes?: string;
}