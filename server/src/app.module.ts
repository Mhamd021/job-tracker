import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { join } from 'path';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ApplicationsModule } from './applications/applications.module';
import { formatError } from './common/format-error';
import { graphqlSecurityOptions } from './graphql.options';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: join(__dirname, '..', '.env'),
    }),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      
      driver: ApolloDriver,
      autoSchemaFile: join(process.cwd(), 'src/schema.gql'),
      sortSchema: true,
      formatError,
      includeStacktraceInErrorResponses: false,
      ...graphqlSecurityOptions(process.env.NODE_ENV)
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    ApplicationsModule,
  ],
})
export class AppModule {}
