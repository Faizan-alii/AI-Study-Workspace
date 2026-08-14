import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { v4 as uuid } from 'uuid';
import { JsonStore } from '../common/utils/json-store';
import { GeminiService } from '../ai/gemini.service';
import { CreateStudyPlanDto } from './dto/create-study-plan.dto';
import { StudyPlanPayload } from '../ai/schemas/validators';

export interface StoredStudyPlan extends StudyPlanPayload {
  id: string;
  createdAt: string;
  hoursPerDay: number;
  confidence: 'low' | 'medium' | 'high';
}

@Injectable()
export class StudyPlanService {
  private plans = new JsonStore<StoredStudyPlan>('study_plans.json');

  constructor(private readonly gemini: GeminiService) {}

  async create(dto: CreateStudyPlanDto): Promise<StoredStudyPlan> {
    const examDate = new Date(dto.examDate);
    if (Number.isNaN(examDate.getTime()) || examDate < new Date(new Date().toDateString())) {
      throw new BadRequestException('Exam date must be a valid date in the future.');
    }

    const result = await this.gemini.generateStudyPlan({
      subject: dto.subject,
      examDate: dto.examDate,
      hoursPerDay: dto.hoursPerDay,
      confidence: dto.confidence,
      topics: dto.topics,
    });

    const plan: StoredStudyPlan = {
      id: uuid(),
      createdAt: new Date().toISOString(),
      hoursPerDay: dto.hoursPerDay,
      confidence: dto.confidence,
      ...result,
    };
    this.plans.set(plan.id, plan);
    return plan;
  }

  findAll(): StoredStudyPlan[] {
    return this.plans.getAll().sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }

  findOneOrThrow(id: string): StoredStudyPlan {
    const plan = this.plans.get(id);
    if (!plan) throw new NotFoundException('Study plan not found.');
    return plan;
  }

  latest(): StoredStudyPlan | null {
    const all = this.findAll();
    return all.length > 0 ? all[0] : null;
  }
}
