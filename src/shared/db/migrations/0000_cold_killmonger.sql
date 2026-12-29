CREATE TABLE "Login" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"StudentName" text NOT NULL,
	"UniversityEmail" text NOT NULL
);
