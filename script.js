// Enhanced To-Do app with gradient background, frosted cards, animated UI and progress bar.

(function () {
	const STORAGE_KEY = 'todo_tasks_v2';

	const fmtDate = (iso) => {
		try {
			const d = new Date(iso);
			return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
		} catch (e) { return iso; }
	};

	function $(sel) { return document.querySelector(sel); }

	function createApp() {
		const app = $('#app');
		if (!app) return;

			// Card (frosted-glass) - we'll set stronger light/dark backgrounds in applyShadows
			const card = document.createElement('div');
			card.classList.add('w-full','max-w-3xl','mx-auto','p-8','rounded-3xl','backdrop-blur-sm','shadow-2xl','ring-1');

			// Theme toggle
			const themeToggle = document.createElement('button');
			themeToggle.classList.add('ml-4','px-3','py-1','rounded-lg','bg-white/90','dark:bg-slate-800','text-slate-900','dark:text-slate-100','hover:brightness-95','transition');
			themeToggle.setAttribute('aria-label','Toggle theme');
			themeToggle.innerHTML = '🌙';
				// load theme
				const storedTheme = localStorage.getItem('todo_theme');
				const isDarkInit = storedTheme === 'dark';
				if (isDarkInit) document.documentElement.classList.add('dark');
				themeToggle.innerHTML = isDarkInit ? '☀️' : '🌙';
					themeToggle.addEventListener('click', () => {
						const isDark = document.documentElement.classList.toggle('dark');
						localStorage.setItem('todo_theme', isDark ? 'dark' : 'light');
						themeToggle.innerHTML = isDark ? '☀️' : '🌙';
						applyShadows();
					});

		// Title row
		const title = document.createElement('h1');
		title.classList.add('text-4xl','font-extrabold','mb-4','text-slate-900','dark:text-slate-100','drop-shadow-sm');
		title.textContent = 'To-Do List';

		// Subtitle (today)
		const subtitle = document.createElement('p');
		subtitle.classList.add('text-sm','mb-6','text-slate-700','dark:text-slate-300');
		subtitle.textContent = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

		// Input area: text + date + big circular + button
		const inputRow = document.createElement('div');
		inputRow.classList.add('flex','gap-3','items-center','mb-6','flex-wrap');

		const textInput = document.createElement('input');
		textInput.type = 'text';
		textInput.placeholder = 'Add a new task...';
		textInput.classList.add('flex-1','min-w-0','px-4','py-3','rounded-xl','bg-white/90','dark:bg-slate-800','placeholder:text-slate-500','focus:ring-4','focus:ring-indigo-300','transition','shadow-sm','text-slate-900','dark:text-slate-100');
		textInput.setAttribute('aria-label','Task name');

		const dateInput = document.createElement('input');
		dateInput.type = 'date';
		dateInput.classList.add('px-4','py-3','rounded-xl','bg-white/90','dark:bg-slate-800','focus:ring-4','focus:ring-indigo-300','transition','shadow-sm','text-slate-900','dark:text-slate-100');
		// default to today
		const todayISO = new Date().toISOString().slice(0,10);
		dateInput.value = todayISO;
		dateInput.setAttribute('aria-label','Task date');

		const addBtn = document.createElement('button');
		addBtn.type = 'button';
		addBtn.classList.add('w-16','h-16','rounded-full','bg-white','dark:bg-slate-900','flex','items-center','justify-center','text-2xl','shadow-xl','hover:scale-105','transition','ring-4','ring-transparent','hover:ring-indigo-200');
		addBtn.innerHTML = '<span class="text-indigo-600 dark:text-indigo-300 font-bold">+</span>';
		addBtn.setAttribute('aria-label','Add task');

		inputRow.appendChild(textInput);
		inputRow.appendChild(dateInput);
		inputRow.appendChild(addBtn);

		// Task list
		const list = document.createElement('ul');
		list.classList.add('space-y-3','mb-6');
		list.setAttribute('aria-label','Tasks');

		// Progress bar
		const progressWrap = document.createElement('div');
		progressWrap.classList.add('w-full','bg-white/30','dark:bg-black/30','rounded-full','h-4','overflow-hidden','mt-4');
		const progressFill = document.createElement('div');
		progressFill.classList.add('h-4','bg-red-500','transition-all','duration-500');
		progressFill.style.width = '0%';
		progressWrap.appendChild(progressFill);

		const progressText = document.createElement('div');
		progressText.classList.add('text-sm','mt-2','text-slate-800','dark:text-slate-100');
		progressText.textContent = '0 / 0 completed';

			// header: title + theme toggle + filters
			const headerRow = document.createElement('div');
			headerRow.classList.add('flex','items-center','justify-between','gap-4','flex-wrap');
			const leftHeader = document.createElement('div');
			leftHeader.appendChild(title);
			leftHeader.appendChild(subtitle);

			// Filters (All / Today / Upcoming)
			const filters = document.createElement('div');
			filters.classList.add('flex','items-center','gap-2','mt-2');
			const filterAllBtn = document.createElement('button');
			const filterTodayBtn = document.createElement('button');
			const filterUpcomingBtn = document.createElement('button');
			[filterAllBtn, filterTodayBtn, filterUpcomingBtn].forEach(b=>{
				// readable in both light and dark modes
				b.classList.add('px-3','py-1','rounded-lg','bg-white/80','dark:bg-slate-800','text-slate-800','dark:text-slate-200','hover:brightness-95','transition','ring-0');
				b.setAttribute('aria-pressed','false');
			});
			filterAllBtn.textContent = 'All';
			filterTodayBtn.textContent = 'Today';
			filterUpcomingBtn.textContent = 'Upcoming';
			filters.appendChild(filterAllBtn);
			filters.appendChild(filterTodayBtn);
			filters.appendChild(filterUpcomingBtn);

			const rightHead = document.createElement('div');
			rightHead.classList.add('flex','items-center','gap-4');
			rightHead.appendChild(filters);
			rightHead.appendChild(themeToggle);

			headerRow.appendChild(leftHeader);
			headerRow.appendChild(rightHead);
			card.appendChild(headerRow);
		card.appendChild(inputRow);
		card.appendChild(list);
		card.appendChild(progressWrap);
		card.appendChild(progressText);
		app.appendChild(card);

		// tasks management
		let tasks = [];
		try { const raw = localStorage.getItem(STORAGE_KEY); tasks = raw ? JSON.parse(raw) : []; } catch (e) { tasks = []; }

		function save() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); } catch (e) {} }

			function updateProgress() {
			const total = tasks.length;
			const done = tasks.filter(t => t.done).length;
			const pct = total === 0 ? 0 : Math.round((done/total)*100);
			progressFill.style.width = pct + '%';
			progressText.textContent = `${done} / ${total} completed`;
			if (total > 0 && done === total) {
				progressFill.classList.remove('bg-red-500');
				progressFill.classList.add('bg-green-500');
			} else {
				progressFill.classList.remove('bg-green-500');
				progressFill.classList.add('bg-red-500');
			}
				// update shadows to match theme
				applyShadows();
		}

		function animateIn(el) {
			el.classList.add('opacity-0','translate-y-3');
			requestAnimationFrame(() => {
				el.classList.remove('opacity-0');
				el.classList.remove('translate-y-3');
				el.classList.add('transition','duration-300','ease-out');
			});
		}

			function applyShadows() {
				const isDark = document.documentElement.classList.contains('dark');
				// stronger card background and shadow per theme
				if (isDark) {
					card.style.backgroundColor = 'rgba(6,10,18,0.92)';
					card.style.boxShadow = '0 30px 80px rgba(2,6,23,0.8), 0 0 80px rgba(99,102,241,0.06)';
					progressWrap.style.backgroundColor = 'rgba(255,255,255,0.04)';
					// ensure title/subtitle/progress text are clearly visible in dark
					try { title.style.color = '#E6EDF3'; subtitle.style.color = 'rgba(230,237,243,0.8)'; progressText.style.color = 'rgba(230,237,243,0.9)'; } catch(e){}
				} else {
					card.style.backgroundColor = 'rgba(255,255,255,0.98)';
					card.style.boxShadow = '0 30px 70px rgba(16,24,40,0.12), 0 0 50px rgba(99,102,241,0.04)';
					progressWrap.style.backgroundColor = 'rgba(15,23,42,0.04)';
					// ensure title/subtitle/progress text are clearly visible in light
					try { title.style.color = '#0f172a'; subtitle.style.color = 'rgba(15,23,42,0.8)'; progressText.style.color = 'rgba(15,23,42,0.9)'; } catch(e){}
				}
				// update list item shadows more visibly
				document.querySelectorAll('#app li').forEach(li => {
					if (isDark) li.style.boxShadow = '0 12px 30px rgba(2,6,23,0.6)';
					else li.style.boxShadow = '0 10px 24px rgba(16,24,40,0.08)';
				});
				// adjust progressFill color depending on completion and theme
				try {
					const total = tasks.length;
					const done = tasks.filter(t=>t.done).length;
					if (total > 0 && done === total) {
						progressFill.style.backgroundColor = isDark ? '#22c55e' : '#16a34a';
					} else {
						progressFill.style.backgroundColor = isDark ? '#fb7185' : '#ef4444';
					}
				} catch (e) {}
			}

			// filter state: 'all' | 'today' | 'upcoming'
			let filterState = 'all';

			filterAllBtn.addEventListener('click', ()=>{ filterState='all'; setFilterButtons(); render(); });
			filterTodayBtn.addEventListener('click', ()=>{ filterState='today'; setFilterButtons(); render(); });
			filterUpcomingBtn.addEventListener('click', ()=>{ filterState='upcoming'; setFilterButtons(); render(); });

			// set initial active filter button
			setFilterButtons();

			function setFilterButtons(){
				[filterAllBtn, filterTodayBtn, filterUpcomingBtn].forEach(b=>{
					b.classList.remove('bg-indigo-600','text-white','dark:bg-indigo-500');
					b.setAttribute('aria-pressed','false');
				});
				if (filterState === 'all') { filterAllBtn.classList.add('bg-indigo-600','text-white'); filterAllBtn.setAttribute('aria-pressed','true'); }
				if (filterState === 'today') { filterTodayBtn.classList.add('bg-indigo-600','text-white'); filterTodayBtn.setAttribute('aria-pressed','true'); }
				if (filterState === 'upcoming') { filterUpcomingBtn.classList.add('bg-indigo-600','text-white'); filterUpcomingBtn.setAttribute('aria-pressed','true'); }
			}

			function render() {
				list.innerHTML = '';
				// determine filtered tasks
				const today = new Date().toISOString().slice(0,10);
				let toShow = tasks.slice();
				if (filterState === 'today') toShow = toShow.filter(t => (t.date || today) === today);
				if (filterState === 'upcoming') toShow = toShow.filter(t => (t.date || today) > today);
				// sort by date asc
				toShow.sort((a,b)=> (a.date||today).localeCompare(b.date||today));
				toShow.slice().reverse().forEach(task => {
			const li = document.createElement('li');
			li.classList.add('flex','items-center','justify-between','p-4','rounded-2xl','border','border-white/30','shadow-sm','hover:-translate-y-1','transition-transform','duration-200','ease-out','transform');
						// brighter shadow on hover via inline style will be applied by applyShadows()

				const left = document.createElement('div');
				left.classList.add('flex','flex-col');
				const name = document.createElement('span');
				name.classList.add('font-medium','text-slate-900','dark:text-slate-100');
				name.textContent = task.text;
				if (task.done) name.classList.add('line-through','opacity-60');

			const date = document.createElement('small');
			date.classList.add('text-xs','text-slate-600','dark:text-slate-300');
			date.textContent = fmtDate(task.date || todayISO);

				left.appendChild(name);
				left.appendChild(date);

								const right = document.createElement('div');
						right.classList.add('flex','items-center','gap-3');

							// completion checkbox (explicit control)
								const chk = document.createElement('input');
								chk.type = 'checkbox';
								chk.classList.add('w-5','h-5','rounded','accent-indigo-600');
								chk.checked = !!task.done;
								chk.addEventListener('click', (e) => {
									e.stopPropagation();
								});
								chk.addEventListener('change', (e) => {
									task.done = e.target.checked;
									save(); render(); updateProgress();
								});
							// put checkbox at left
							li.appendChild(chk);

						const editBtn = document.createElement('button');
						editBtn.classList.add('text-sm','px-2','py-1','rounded-lg','bg-indigo-500','text-white','hover:bg-indigo-600');
						editBtn.setAttribute('aria-label','Edit task');
						editBtn.textContent = 'Edit';
						editBtn.addEventListener('click', (e) => {
							e.stopPropagation();
							// show inline edit controls
							showEditInline(task, li);
						});

							const del = document.createElement('button');
							del.classList.add('text-sm','px-2','py-1','rounded-lg','bg-rose-500','dark:bg-rose-600','text-white','hover:bg-rose-600','shadow');
						del.setAttribute('aria-label','Delete task');
						del.innerHTML = '❌';
						del.addEventListener('click', (e) => {
							e.stopPropagation();
							tasks = tasks.filter(t => t.id !== task.id);
							save(); render(); updateProgress();
						});

								// clicking the li does not toggle completion anymore (use checkbox)

					right.appendChild(editBtn);
					right.appendChild(del);

						li.appendChild(left);
						li.appendChild(right);

						// ensure explicit background & text contrast depending on theme
						const isDarkNow = document.documentElement.classList.contains('dark');
						if (isDarkNow) {
							li.style.backgroundColor = 'rgba(10,15,25,0.6)';
							li.style.color = '#E6EDF3';
							date.style.color = 'rgba(230,237,243,0.7)';
						} else {
							li.style.backgroundColor = 'rgba(255,255,255,0.92)';
							li.style.color = '#0f172a';
							date.style.color = 'rgba(15,23,42,0.6)';
						}

						list.appendChild(li);
						// animate
						animateIn(li);
			});

			updateProgress();
		}

				// Inline edit UI for a task
				function showEditInline(task, li) {
					// create edit row
					const editRow = document.createElement('div');
					editRow.classList.add('flex','items-center','gap-2','w-full');

					const editText = document.createElement('input');
					editText.type = 'text';
					editText.value = task.text;
					editText.classList.add('flex-1','px-3','py-2','rounded-lg','border','border-slate-300','bg-white','dark:bg-slate-800','text-slate-900','dark:text-white');

					const editDate = document.createElement('input');
					editDate.type = 'date';
					editDate.value = task.date;
					editDate.classList.add('px-3','py-2','rounded-lg','border','border-slate-300','bg-white','dark:bg-slate-800','text-slate-900','dark:text-white');

					const saveBtn = document.createElement('button');
					saveBtn.classList.add('px-3','py-2','rounded-lg','bg-green-500','text-white');
					saveBtn.textContent = 'Save';
					const cancelBtn = document.createElement('button');
					cancelBtn.classList.add('px-3','py-2','rounded-lg','bg-gray-200','dark:bg-slate-700','text-black','dark:text-white');
					cancelBtn.textContent = 'Cancel';

					editRow.appendChild(editText);
					editRow.appendChild(editDate);
					editRow.appendChild(saveBtn);
					editRow.appendChild(cancelBtn);

					// replace li content temporarily
					const parent = li.parentElement;
					const placeholder = document.createElement('li');
					placeholder.classList.add('p-0');
					parent.insertBefore(placeholder, li.nextSibling);
					li.style.display = 'none';
					parent.insertBefore(editRow, placeholder);

					cancelBtn.addEventListener('click', () => {
						editRow.remove();
						li.style.display = '';
						placeholder.remove();
					});

					saveBtn.addEventListener('click', () => {
						const newText = editText.value.trim();
						const newDate = editDate.value;
						if (!newText) { alert('Task name cannot be empty'); editText.focus(); return; }
						task.text = newText;
						task.date = newDate;
						save();
						editRow.remove();
						placeholder.remove();
						li.style.display = '';
						render();
					});
				}

		addBtn.addEventListener('click', () => {
			const text = textInput.value.trim();
			const date = dateInput.value || todayISO;
			if (!text) { alert('Please enter a task.'); textInput.focus(); return; }
			tasks.push({ id: Date.now().toString(), text, date, done: false });
			textInput.value = '';
			save(); render(); updateProgress();
			textInput.focus();
		});

		textInput.addEventListener('keydown', (e) => {
			if (e.key === 'Enter') addBtn.click();
		});

		render();
		updateProgress();
	}

	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', createApp);
	else createApp();

})();

