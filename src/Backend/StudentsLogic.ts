import {z} from 'zod'
import { eq, and } from 'drizzle-orm';
import { Router } from "express";

import { db } from "../db/client.ts";
import { studentTable } from "./schema.ts";

//restricted-access BFS learning application
// - Service functions: perform database operations.
// - API routes: expose those functions through HTTP requests.

//Shape of getting Student Info from the form
const studentInfo
    = z.strictObject
(
    {
        Name: z.string().min(1).max(70),
        Email: z.email({error: "Please enter a valid email address"})
    });

export type stdInfo = z.infer<typeof studentInfo>;

//ACCESS: Student in the db, can access the content - Service of checking against the db table;
export async function existsInStudents(student: stdInfo): Promise<boolean>
{
    //validate data received from the frontend:
    const result = studentInfo.safeParse(student);
    if(result.success)
    {
        //check if the student in our fixed db:
        const [row] = await db.select().from(studentTable).
        where(and(eq(studentTable.studentName, result.data.Name), eq(studentTable.UniversityEmail, result.data.Email)))
            .limit(1);

        if(row)
        {
            return true;
        }
    }
    return false;

}


//Shape of adding new Student using interface this time:
interface newStudent
{
    name: string,
    email: string,
}
//Add Some Students:
export async function addStudent(student: newStudent): Promise<newStudent | null>
{
    const isValid = studentInfo.safeParse(student);


    if(isValid.success)
    {
        const [insertedStudent] = await db.insert(studentTable).values({
            studentName: isValid.data.Name,
            UniversityEmail: isValid.data.Email
        }).returning();

        if(!insertedStudent)
        {
            return null;
        }
        return {
            name: insertedStudent.studentName,
            email: insertedStudent.UniversityEmail
        };

    }
    //if(!invalid)
    return null;
}


//EXPRESS ROUTERS: to expose the APIs:
// A Router in Express is used to organize and group API endpoints together.

//if the student in the DB, make them access the lesson:
const router = Router();

router.post('/access', async (req, res)=>
{
    try {

        const exists = await existsInStudents(req.body);
        if(!exists)
        {
            return res.status(400).json({
                message: `Student is not enrolled in the course to see the content!`,
            })
        }
        return res.status(200).json({message: `Student Found`})
    }
    catch(err)
    {
        return res.status(500).json({
            message: "Internal server error."
        });
    }

});

// Instructor adds a student
router.post("/add", async (req, res) => {
    try {
        const student = await addStudent(req.body);

        if (!student) {
            return res.status(400).json({
                message: "Invalid student information."
            });
        }

        return res.status(201).json(student);

    } catch (error) {
        return res.status(500).json({
            message: "Internal server error."
        });
    }
});

export default router;