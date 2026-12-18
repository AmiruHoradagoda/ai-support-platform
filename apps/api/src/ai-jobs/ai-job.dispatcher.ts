import { AiJobStatus } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import { AiQueueProducer } from './queue/ai-queue.producer';

export class AiJobDispatcher {
  private lastId?: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly producer: AiQueueProducer,
  ) {}

  async dispatchBatch(): Promise<void> {
    const jobs = await this.prisma.aiJob.findMany({
      where: {
        status: AiJobStatus.QUEUED,

        ...(this.lastId ? { id: { gt: this.lastId } } : {}),
      },

      orderBy: { id: 'asc' },
      take: 50,

      select: {
        id: true,
        execution: true,
      },
    });

    for (const job of jobs) {
      const payload = {
        aiJobId: job.id,
        execution: job.execution,
      };

      const existing = await this.producer.getJob(payload);

      if (!existing) {
        await this.producer.enqueue(payload);

        console.log('AI job dispatched:', job.id);
      }
    }

    this.lastId = jobs.length === 50 ? jobs[jobs.length - 1].id : undefined;
  }
}
