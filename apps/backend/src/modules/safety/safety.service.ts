import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Block } from './block.entity';
import { Report } from './report.entity';

@Injectable()
export class SafetyService {
  constructor(
    @InjectRepository(Block) private blockRepo: Repository<Block>,
    @InjectRepository(Report) private reportRepo: Repository<Report>,
  ) {}

  async block(blockerId: string, blockedId: string): Promise<void> {
    const existing = await this.blockRepo.findOne({ where: { blockerId, blockedId } });
    if (!existing) {
      await this.blockRepo.save(this.blockRepo.create({ blockerId, blockedId }));
    }
  }

  async unblock(blockerId: string, blockedId: string): Promise<void> {
    await this.blockRepo.delete({ blockerId, blockedId });
  }

  async isBlocked(userId: string, targetId: string): Promise<boolean> {
    const count = await this.blockRepo.count({
      where: [
        { blockerId: userId, blockedId: targetId },
        { blockerId: targetId, blockedId: userId },
      ],
    });
    return count > 0;
  }

  async report(
    reporterId: string,
    reportedId: string,
    reason: string,
    description?: string,
  ): Promise<Report> {
    const rep = this.reportRepo.create({ reporterId, reportedId, reason, description });
    return this.reportRepo.save(rep);
  }

  async listReports(status?: string): Promise<Report[]> {
    const where = status ? { status } : {};
    return this.reportRepo.find({
      where,
      relations: ['reporter', 'reported'],
      order: { createdAt: 'DESC' },
    });
  }

  async updateReportStatus(reportId: string, status: string): Promise<void> {
    await this.reportRepo.update(reportId, { status });
  }
}
