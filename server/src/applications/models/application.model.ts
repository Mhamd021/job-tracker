import { ObjectType, Field, ID, registerEnumType } from '@nestjs/graphql';
import { Status } from '../../../generated/prisma/client';



registerEnumType(Status, { name: 'Status' });

@ObjectType()
export class Application {
  @Field(() => ID)
  id!: string;

  @Field()
  companyName!: string;

  @Field({ nullable: true })
  companyUrl?: string;

  @Field()
  jobRole!: string;

  @Field(() => Status)
  status!: Status;

  @Field({ nullable: true })
  notes?: string;

  @Field()
  appliedAt!: Date;

  @Field()
  updatedAt!: Date;

  @Field()
  userId!: string;
}