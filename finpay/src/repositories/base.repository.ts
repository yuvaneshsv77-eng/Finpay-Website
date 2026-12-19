/**
 * Base Repository - Generic CRUD operations
 * All repositories extend this class
 */

import { prisma } from '../config/database';

export abstract class BaseRepository {
  protected readonly db = prisma;
}
