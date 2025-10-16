import { MigrationInterface, QueryRunner } from 'typeorm'

export class Migrations1721842380877 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `INSERT INTO "user" ("email", "firstName", "lastName", "displayName", "role")
    VALUES ('novabot@novaops.ai', 'Nova', 'Bot', 'novaBot', 'superadmin');`
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DELETE FROM "user" WHERE email = 'novabot@novaops.ai';`)
  }
}
