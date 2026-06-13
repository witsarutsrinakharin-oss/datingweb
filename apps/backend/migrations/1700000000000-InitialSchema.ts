import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1700000000000 implements MigrationInterface {
  async up(qr: QueryRunner): Promise<void> {
    await qr.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
    await qr.query(`CREATE EXTENSION IF NOT EXISTS "postgis"`);

    await qr.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR UNIQUE NOT NULL,
        password_hash VARCHAR,
        full_name VARCHAR NOT NULL,
        nickname VARCHAR NOT NULL,
        gender VARCHAR NOT NULL,
        interested_in VARCHAR NOT NULL,
        birth_date DATE NOT NULL,
        bio TEXT,
        interests TEXT[] DEFAULT '{}',
        languages TEXT[] DEFAULT '{}',
        city VARCHAR,
        avatar_url VARCHAR,
        cover_url VARCHAR,
        role VARCHAR NOT NULL DEFAULT 'user',
        is_online BOOLEAN NOT NULL DEFAULT false,
        last_active_at TIMESTAMPTZ,
        google_id VARCHAR,
        facebook_id VARCHAR,
        is_suspended BOOLEAN NOT NULL DEFAULT false,
        is_banned BOOLEAN NOT NULL DEFAULT false,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    await qr.query(`
      CREATE TABLE IF NOT EXISTS user_settings (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        share_location BOOLEAN NOT NULL DEFAULT false,
        show_online_status BOOLEAN NOT NULL DEFAULT true,
        show_distance BOOLEAN NOT NULL DEFAULT true,
        allow_photo_requests BOOLEAN NOT NULL DEFAULT true,
        allow_direct_messages BOOLEAN NOT NULL DEFAULT true,
        language VARCHAR NOT NULL DEFAULT 'en',
        notifications_enabled BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    await qr.query(`
      CREATE TABLE IF NOT EXISTS user_locations (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        lat DECIMAL(8,4) NOT NULL,
        lng DECIMAL(8,4) NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    await qr.query(`
      CREATE TABLE IF NOT EXISTS photos (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        url VARCHAR NOT NULL,
        is_private BOOLEAN NOT NULL DEFAULT false,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    await qr.query(`
      CREATE TABLE IF NOT EXISTS photo_requests (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        requester_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        target_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        status VARCHAR NOT NULL DEFAULT 'pending',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE(requester_id, target_id)
      )
    `);

    await qr.query(`
      CREATE TABLE IF NOT EXISTS conversations (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    await qr.query(`
      CREATE TABLE IF NOT EXISTS conversation_participants (
        conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        PRIMARY KEY (conversation_id, user_id)
      )
    `);

    await qr.query(`
      CREATE TABLE IF NOT EXISTS messages (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
        sender_id UUID NOT NULL REFERENCES users(id),
        content TEXT,
        image_url VARCHAR,
        is_read BOOLEAN NOT NULL DEFAULT false,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    await qr.query(`
      CREATE TABLE IF NOT EXISTS global_chat_channels (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR UNIQUE NOT NULL,
        description TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    await qr.query(`
      CREATE TABLE IF NOT EXISTS global_chat_messages (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        channel_id UUID NOT NULL REFERENCES global_chat_channels(id) ON DELETE CASCADE,
        sender_id UUID NOT NULL REFERENCES users(id),
        content TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    await qr.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        type VARCHAR NOT NULL,
        reference_id UUID,
        is_read BOOLEAN NOT NULL DEFAULT false,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    await qr.query(`
      CREATE TABLE IF NOT EXISTS likes (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        liker_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        liked_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE(liker_id, liked_id)
      )
    `);

    await qr.query(`
      CREATE TABLE IF NOT EXISTS blocks (
        blocker_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        blocked_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY (blocker_id, blocked_id)
      )
    `);

    await qr.query(`
      CREATE TABLE IF NOT EXISTS reports (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        reporter_id UUID REFERENCES users(id),
        reported_id UUID REFERENCES users(id),
        reason VARCHAR NOT NULL,
        description TEXT,
        status VARCHAR NOT NULL DEFAULT 'pending',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    // Indexes
    await qr.query(`CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id, created_at DESC)`);
    await qr.query(`CREATE INDEX IF NOT EXISTS idx_global_chat_messages_channel ON global_chat_messages(channel_id, created_at DESC)`);
    await qr.query(`CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read, created_at DESC)`);
    await qr.query(`CREATE INDEX IF NOT EXISTS idx_user_locations_updated ON user_locations(updated_at DESC)`);
  }

  async down(qr: QueryRunner): Promise<void> {
    await qr.query(`DROP TABLE IF EXISTS reports CASCADE`);
    await qr.query(`DROP TABLE IF EXISTS blocks CASCADE`);
    await qr.query(`DROP TABLE IF EXISTS likes CASCADE`);
    await qr.query(`DROP TABLE IF EXISTS notifications CASCADE`);
    await qr.query(`DROP TABLE IF EXISTS global_chat_messages CASCADE`);
    await qr.query(`DROP TABLE IF EXISTS global_chat_channels CASCADE`);
    await qr.query(`DROP TABLE IF EXISTS messages CASCADE`);
    await qr.query(`DROP TABLE IF EXISTS conversation_participants CASCADE`);
    await qr.query(`DROP TABLE IF EXISTS conversations CASCADE`);
    await qr.query(`DROP TABLE IF EXISTS photo_requests CASCADE`);
    await qr.query(`DROP TABLE IF EXISTS photos CASCADE`);
    await qr.query(`DROP TABLE IF EXISTS user_locations CASCADE`);
    await qr.query(`DROP TABLE IF EXISTS user_settings CASCADE`);
    await qr.query(`DROP TABLE IF EXISTS users CASCADE`);
  }
}
