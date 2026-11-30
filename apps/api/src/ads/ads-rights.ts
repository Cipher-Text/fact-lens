import { UnprocessableEntityException } from '@nestjs/common';
import type { Pool, PoolClient } from 'pg';

/**
 * An ad's image may be booked only if the library holds it, it is processed, its rights allow the web and have not
 * expired (ADR-070). The public media rule then serves it while a live ad uses it (media.service.ts, publicFile).
 */
export async function assertAdImageCleared(db: Pool | PoolClient, mediaAssetId: string): Promise<void> {
  const { rows } = await db.query<{ processing_state: string; permitted_channels: string[]; rights_expires_at: Date | null }>(
    'SELECT processing_state, permitted_channels, rights_expires_at FROM media_asset WHERE id = $1',
    [mediaAssetId],
  );
  const image = rows[0];
  if (!image) throw new UnprocessableEntityException({ message: 'The image is not in the media library', reason: 'ad_image_missing' });
  if (image.processing_state !== 'ready') {
    throw new UnprocessableEntityException({ message: 'The image is still being processed', reason: 'ad_image_not_ready' });
  }
  if (!image.permitted_channels.includes('web')) {
    throw new UnprocessableEntityException({ message: 'The image is not cleared for the web', reason: 'ad_image_not_cleared_for_web' });
  }
  if (image.rights_expires_at && image.rights_expires_at.getTime() <= Date.now()) {
    throw new UnprocessableEntityException({ message: 'The rights to the image have expired', reason: 'ad_image_rights_expired' });
  }
}
