import { clearLookupCache, setLookupCache } from '../../resolution/lookup-cache';

export function seedLookupCache() {
	clearLookupCache();
	setLookupCache('school', [
		{ id: 1, value: 'School of Humanities', searchText: 'School of Humanities' },
		{ id: 2, value: 'Wiess School of Natural Sciences', searchText: 'Wiess School of Natural Sciences' },
		{
			id: 3,
			value: 'George R. Brown School of Engineering',
			searchText: 'George R. Brown School of Engineering'
		}
	]);
	setLookupCache('department', [
		{
			id: 30,
			value: 'Computer Science',
			searchText: 'Computer Science',
			context: { school_name: 'George R. Brown School of Engineering' }
		},
		{
			id: 10,
			value: 'History',
			searchText: 'History',
			context: { school_name: 'School of Humanities' }
		},
		{
			id: 20,
			value: 'Chemistry',
			searchText: 'Chemistry',
			context: { school_name: 'Wiess School of Natural Sciences' }
		}
	]);
	setLookupCache('faculty', [
		{
			id: 1003,
			value: 'Michael Wong',
			searchText: 'Michael Wong mwong.cs@example.edu',
			context: {
				title: 'Professor',
				department_name: 'Computer Science',
				school_name: 'George R. Brown School of Engineering'
			}
		},
		{
			id: 1004,
			value: 'Michael Wong',
			searchText: 'Michael Wong mwong.bio@example.edu',
			context: {
				title: 'Associate Professor',
				department_name: 'Bioengineering',
				school_name: 'George R. Brown School of Engineering'
			}
		},
		{
			id: 1001,
			value: 'Sarah Chen',
			searchText: 'Sarah Chen schen@example.edu',
			context: {
				title: 'Assistant Professor',
				department_name: 'Computer Science',
				school_name: 'George R. Brown School of Engineering'
			}
		}
	]);
}
