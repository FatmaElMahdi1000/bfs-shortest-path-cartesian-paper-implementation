import {uuid, pgTable, text } from 'drizzle-orm/pg-core'
import {z} from 'zod'


export const studentTable = pgTable("studentTable",
    {
        id : uuid('id').primaryKey().defaultRandom(),
        studentName: text('StudentName').notNull(),
        UniversityEmail: text('UniversityEmail').notNull()
    });



