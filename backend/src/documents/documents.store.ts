import { Injectable } from '@nestjs/common';
import { JsonStore } from '../common/utils/json-store';
import { StudyDocument } from './document.types';

@Injectable()
export class DocumentsStore {
  private store = new JsonStore<StudyDocument>('documents.json');

  create(doc: StudyDocument): StudyDocument {
    return this.store.set(doc.id, doc);
  }

  findAll(): StudyDocument[] {
    return this.store.getAll().sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }

  findOne(id: string): StudyDocument | undefined {
    return this.store.get(id);
  }

  update(id: string, patch: Partial<StudyDocument>): StudyDocument | undefined {
    return this.store.update(id, patch);
  }

  delete(id: string): boolean {
    return this.store.delete(id);
  }
}
