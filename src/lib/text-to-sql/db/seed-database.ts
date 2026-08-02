import type { AsyncDuckDBConnection } from '@duckdb/duckdb-wasm';

export async function seedDatabase(conn: AsyncDuckDBConnection) {
	await createTables(conn);
	await insertSchools(conn);
	await insertDepartments(conn);
	await insertFaculty(conn);
	await insertFacultyMetrics(conn);
}

async function createTables(conn: AsyncDuckDBConnection) {
	await conn.query(`
		CREATE TABLE schools (
			school_id INTEGER PRIMARY KEY,
			school_name VARCHAR
		);

		CREATE TABLE departments (
			department_id INTEGER PRIMARY KEY,
			department_name VARCHAR,
			school_id INTEGER,
			school_name VARCHAR
		);

		CREATE TABLE faculty (
			aauid INTEGER,
			display_name VARCHAR,
			email VARCHAR,
			title VARCHAR,
			department_id INTEGER,
			department_name VARCHAR,
			school_name VARCHAR
		);

		CREATE TABLE faculty_metrics_current (
			aauid INTEGER,
			department_id INTEGER,
			sri_percentile DOUBLE
		);
	`);
}

async function insertSchools(conn: AsyncDuckDBConnection) {
	await conn.query(`
		INSERT INTO schools VALUES
			(1, 'School of Humanities'),
			(2, 'Wiess School of Natural Sciences'),
			(3, 'George R. Brown School of Engineering');
	`);
}

async function insertDepartments(conn: AsyncDuckDBConnection) {
	await conn.query(`
		INSERT INTO departments VALUES
			(10, 'History', 1, 'School of Humanities'),
			(11, 'Economics', 1, 'School of Humanities'),
			(20, 'Chemistry', 2, 'Wiess School of Natural Sciences'),
			(21, 'Physics', 2, 'Wiess School of Natural Sciences'),
			(30, 'Computer Science', 3, 'George R. Brown School of Engineering'),
			(31, 'Bioengineering', 3, 'George R. Brown School of Engineering');
	`);
}

async function insertFaculty(conn: AsyncDuckDBConnection) {
	await conn.query(`
		INSERT INTO faculty VALUES
			(1001, 'Sarah Chen', 'schen@example.edu', 'Assistant Professor', 30, 'Computer Science', 'George R. Brown School of Engineering'),
			(1002, 'James Park', 'jpark@example.edu', 'Professor', 30, 'Computer Science', 'George R. Brown School of Engineering'),
			(1003, 'Michael Wong', 'mwong.cs@example.edu', 'Professor', 30, 'Computer Science', 'George R. Brown School of Engineering'),
			(1004, 'Michael Wong', 'mwong.bio@example.edu', 'Associate Professor', 31, 'Bioengineering', 'George R. Brown School of Engineering'),
			(1005, 'Aisha Khan', 'akhan@example.edu', 'Assistant Professor', 31, 'Bioengineering', 'George R. Brown School of Engineering'),
			(1006, 'Elena Rossi', 'erossi@example.edu', 'Lecturer', 30, 'Computer Science', 'George R. Brown School of Engineering'),
			(1007, 'David Okonkwo', 'dokonkwo@example.edu', 'Associate Professor', 20, 'Chemistry', 'Wiess School of Natural Sciences'),
			(1008, 'Priya Nair', 'pnair@example.edu', 'Assistant Professor', 20, 'Chemistry', 'Wiess School of Natural Sciences'),
			(1009, 'Tom Bradley', 'tbradley@example.edu', 'Professor', 21, 'Physics', 'Wiess School of Natural Sciences'),
			(1010, 'Hannah Lee', 'hlee@example.edu', 'Assistant Professor', 10, 'History', 'School of Humanities'),
			(1011, 'Carlos Mendez', 'cmendez@example.edu', 'Associate Professor', 11, 'Economics', 'School of Humanities'),
			(1012, 'Nina Patel', 'npatel@example.edu', 'Professor', 11, 'Economics', 'School of Humanities');
	`);
}

async function insertFacultyMetrics(conn: AsyncDuckDBConnection) {
	await conn.query(`
		INSERT INTO faculty_metrics_current VALUES
			(1001, 30, 92.4),
			(1002, 30, 88.1),
			(1003, 30, 95.7),
			(1004, 31, 81.2),
			(1005, 31, 90.5),
			(1006, 30, 55.0),
			(1007, 20, 77.3),
			(1008, 20, 86.0),
			(1009, 21, 93.2),
			(1010, 10, 70.4),
			(1011, 11, 84.6),
			(1012, 11, 91.0);
	`);
}
