const FORBIDDEN_SQL_KEYWORDS = [
	'insert ',
	'update ',
	'delete ',
	'drop ',
	'alter ',
	'create ',
	'attach ',
	'detach ',
	'copy ',
	'install ',
	'load '
];

export function collectReadOnlySqlErrors(sql: string) {
	const errors: string[] = [];
	const normalized = sql.trim().toLowerCase();

	if (!normalized.startsWith('select') && !normalized.startsWith('with')) {
		errors.push('Query must be a SELECT or WITH query.');
	}

	for (const keyword of FORBIDDEN_SQL_KEYWORDS) {
		if (normalized.includes(keyword)) {
			errors.push(`Forbidden SQL operation: ${keyword.trim()}`);
		}
	}

	return errors;
}
