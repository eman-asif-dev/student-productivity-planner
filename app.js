
const DB_KEY = "nexora_users_v1";
const SESSION_KEY = "nexora_session_v1";

let currentUser = null;
let editingTaskId = null;
let activeNoteId = null;
let toastTimer = null;

const $ = id => document.getElementById(id);

const read = (key, fallback) => {
    try {
        const value = JSON.parse(localStorage.getItem(key));
        return value ?? fallback;
    } catch {
        return fallback;
    }
};

const write = (key, value) => {
    localStorage.setItem(key, JSON.stringify(value));
};

const userKey = type =>
    `nexora_${type}_${currentUser.username}`;

const getData = type =>
    read(userKey(type), []);

const setData = (type, data) =>
    write(userKey(type), data);

const escapeHTML = value =>
    String(value).replace(/[&<>"']/g, c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[c]));

const makeId = () =>
    `${Date.now()}_${Math.random().toString(16).slice(2,8)}`;

const nowLocalDate = () => {
    const d = new Date();

    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};

const dateTime = (date, time) =>
    new Date(`${date}T${time}:00`);

const fmt = value =>
    new Date(value).toLocaleString([], {
        dateStyle:'medium',
        timeStyle:'short'
    });

const dueAt = task =>
    dateTime(task.date, task.time);

const isOverdue = task =>
    !task.completedAt &&
    dueAt(task).getTime() < Date.now();


/* TOAST MESSAGE */

function toast(message) {

    const el = $('toast');

    el.textContent = message;
    el.classList.add('show');

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        el.classList.remove('show');
    }, 2800);
}


/* PASSWORD VALIDATION */

function passwordValid(password) {

    const symbols =
        (password.match(/[^A-Za-z0-9]/g) || []).length;

    return (
        password.length >= 8 &&
        /[A-Z]/.test(password) &&
        /[a-z]/.test(password) &&
        /\d/.test(password) &&
        symbols >= 1 &&
        symbols <= 2
    );
}


function setMessage(text, ok = false) {

    $('authMessage').textContent = text;

    $('authMessage').style.color =
        ok ? '#72e0b4' : '#ff9da8';
}


/* REGISTRATION AND LOGIN */

function switchAuth(mode) {

    const register = mode === 'register';

    $('registerForm').classList.toggle(
        'hidden', !register
    );

    $('loginForm').classList.toggle(
        'hidden', register
    );

    $('showRegister').classList.toggle(
        'active', register
    );

    $('showLogin').classList.toggle(
        'active', !register
    );

    $('authTitle').innerHTML = register
        ? 'Create your account<span>.</span>'
        : 'Welcome back<span>.</span>';

    $('authSubtitle').textContent = register
        ? 'A calmer way to plan, focus and make progress.'
        : 'Pick up where you left off.';

    setMessage('');
}


$('showRegister').addEventListener('click', () => {
    switchAuth('register');
});

$('showLogin').addEventListener('click', () => {
    switchAuth('login');
});


/* REGISTER NEW STUDENT */

$('registerForm').addEventListener('submit', e => {

    e.preventDefault();

    const fullName = $('fullName').value.trim();

    const username =
        $('regUsername').value.trim().toLowerCase();

    const password = $('regPassword').value;

    if (!/^[a-z0-9_]{3,20}$/.test(username)) {

        return setMessage(
            'Username must be 3–20 characters.'
        );
    }

    if (!passwordValid(password)) {

        return setMessage(
            'Password needs 8+ characters, uppercase, lowercase, a number and 1–2 symbols.'
        );
    }

    const users = read(DB_KEY, []);

    if (users.some(user =>
        user.username === username
    )) {

        return setMessage(
            'This username is already taken. Choose another one.'
        );
    }

    const newUser = {
        id: makeId(),
        fullName,
        username,
        password,
        bio: '',
        avatar: ''
    };

    users.push(newUser);

    write(DB_KEY, users);

    currentUser = newUser;

    localStorage.setItem(
        SESSION_KEY,
        username
    );

    enterApp();

    toast('Your NEXORA account is ready.');
});


/* LOGIN STUDENT */

$('loginForm').addEventListener('submit', e => {

    e.preventDefault();

    const username =
        $('loginUsername').value.trim().toLowerCase();

    const password =
        $('loginPassword').value;

    const users = read(DB_KEY, []);

    const user = users.find(item =>
        item.username === username &&
        item.password === password
    );

    if (!user) {

        return setMessage(
            'Incorrect username or password.'
        );
    }

    currentUser = user;

    localStorage.setItem(
        SESSION_KEY,
        username
    );

    enterApp();
});


/* LOGOUT */

$('logoutBtn').addEventListener('click', () => {

    localStorage.removeItem(SESSION_KEY);

    currentUser = null;

    $('appView').classList.add('hidden');

    $('authView').classList.remove('hidden');

    $('loginForm').reset();

    switchAuth('login');
});


/* UPDATE PROFILE DATA */

function updateUser(changes) {

    const users = read(DB_KEY, []);

    const index = users.findIndex(user =>
        user.username === currentUser.username
    );

    if (index < 0) return;

    users[index] = {
        ...users[index],
        ...changes
    };

    currentUser = users[index];

    write(DB_KEY, users);
}


/* PROFILE PICTURE */

function setAvatar(element, user) {

    element.innerHTML = '';

    if (user.avatar) {

        const img = document.createElement('img');

        img.src = user.avatar;

        img.alt = 'Profile picture';

        element.appendChild(img);

    } else {

        element.textContent =
            (user.fullName || user.username || 'N')
            .charAt(0).toUpperCase();
    }
}


/* OPEN DASHBOARD */

function enterApp() {

    $('authView').classList.add('hidden');

    $('appView').classList.remove('hidden');

    $('welcomeName').textContent =
        currentUser.fullName.split(' ')[0];

    $('sideName').textContent =
        currentUser.fullName;

    $('sideUsername').textContent =
        '@' + currentUser.username;

    $('todayLabel').textContent =
        new Date().toLocaleDateString([], {
            weekday:'short',
            month:'short',
            day:'numeric'
        });

    setAvatar($('sideAvatar'), currentUser);

    setAvatar($('topAvatar'), currentUser);

    setAvatar($('profileAvatar'), currentUser);

    $('profileDisplayName').textContent =
        currentUser.fullName;

    $('profileHandle').textContent =
        '@' + currentUser.username;

    $('profileFullName').value =
        currentUser.fullName;

    $('profileBio').value =
        currentUser.bio || '';

    renderAll();

    showPage('overview');

    checkAlerts();
}


/* DASHBOARD NAVIGATION */

function showPage(name) {

    document.querySelectorAll('.page').forEach(page => {

        page.classList.toggle(
            'active',
            page.id === `page-${name}`
        );

    });

    document.querySelectorAll('.nav-link').forEach(button => {

        button.classList.toggle(
            'active',
            button.dataset.page === name
        );

    });

    const labels = {

        overview: 'Overview',
        tasks: 'Task manager',
        progress: 'Progress analytics',
        routine: 'Routine & study planner',
        profile: 'My profile',
        notepad: 'My notepad',
        reminders: 'Reminders'

    };

    $('pageTitle').textContent =
        labels[name] || 'Overview';

    $('pageEyebrow').textContent =
        'NEXORA WORKSPACE';
}


document.querySelectorAll('.nav-link').forEach(button => {

    button.addEventListener('click', () => {

        showPage(button.dataset.page);

    });

});


document.querySelectorAll('[data-goto]').forEach(button => {

    button.addEventListener('click', () => {

        showPage(button.dataset.goto);

    });

});


/* TASK MANAGER */

function taskStatus(task) {

    return task.completedAt
        ? 'Completed'
        : isOverdue(task)
        ? 'Overdue'
        : 'Pending';
}


function renderTasks() {

    const tasks = getData('tasks')
        .sort((a,b) => dueAt(a)-dueAt(b));

    const filter =
        $('taskFilter')?.value || 'all';

    const visible = tasks.filter(task =>

        filter === 'all' ||

        (filter === 'completed' && task.completedAt) ||

        (filter === 'pending' &&
            !task.completedAt &&
            !isOverdue(task)) ||

        (filter === 'overdue' && isOverdue(task))

    );

    const list = $('allTaskList');

    list.innerHTML = '';

    if (!visible.length) {

        list.textContent =
            'No tasks in this view yet.';
    }

    visible.forEach(task => {

        const status = taskStatus(task);

        const row = document.createElement('div');

        row.className = 'task-row';

        row.innerHTML = `

            <div class="task-main">

                <strong>
                    ${escapeHTML(task.title)}
                </strong>

                <div class="task-meta">

                    <span class="pill">
                        ${escapeHTML(task.category)}
                    </span>

                    <span class="pill ${
                        status === 'Completed'
                        ? 'done'
                        : status === 'Overdue'
                        ? 'overdue'
                        : ''
                    }">
                        ${status}
                    </span>

                </div>

                <small>
                    Due ${fmt(dueAt(task))}
                    ${task.completedAt
                        ? ` · Finished ${fmt(task.completedAt)}`
                        : ''}
                </small>

            </div>

            <div class="task-buttons">

                ${!task.completedAt
                    ? `<button class="small-btn"
                        data-action="complete"
                        data-id="${task.id}">
                        Complete
                    </button>`
                    : ''}

                <button class="small-btn"
                    data-action="edit"
                    data-id="${task.id}">
                    Edit
                </button>

                <button class="small-btn danger"
                    data-action="delete"
                    data-id="${task.id}">
                    Delete
                </button>

            </div>
        `;

        list.appendChild(row);

    });


    list.querySelectorAll('button').forEach(button => {

        button.addEventListener('click', () => {

            handleTaskAction(
                button.dataset.action,
                button.dataset.id
            );

        });

    });


    /* CALCULATE PROGRESS */

    const today = nowLocalDate();

    const todayTasks = tasks.filter(task =>
        task.date === today
    );

    const completed =
        tasks.filter(task => task.completedAt).length;

    const pending =
        tasks.filter(task =>
            !task.completedAt && !isOverdue(task)
        ).length;

    const overdue =
        tasks.filter(isOverdue).length;

    const score = tasks.length
        ? Math.round(completed / tasks.length * 100)
        : 0;


    $('statTotal').textContent =
        todayTasks.length;

    $('statCompleted').textContent =
        completed;

    $('statPending').textContent =
        pending;

    $('statOverdue').textContent =
        overdue;


    $('overviewScore').textContent =
        score + '%';

    $('overviewRing').style.background =
        `conic-gradient(var(--purple) ${score*3.6}deg,#29334a 0deg)`;


    $('progressBigScore').textContent =
        score + '%';

    $('progressFill').style.width =
        score + '%';


    $('progressRating').textContent =
        score >= 90
        ? 'Excellent consistency — outstanding work!'
        : score >= 70
        ? 'Great progress — keep your momentum.'
        : score >= 40
        ? 'Good start — a little more consistency will help.'
        : 'Keep going. Every completed task counts.';


    $('overviewMotivation').textContent =
        score >= 70
        ? 'You are building strong habits.'
        : 'One focused task at a time.';


    $('earlyCount').textContent =
        tasks.filter(t =>
            t.completedAt &&
            new Date(t.completedAt) < dueAt(t)
        ).length;

    $('onTimeCount').textContent =
        tasks.filter(t =>
            t.completedAt &&
            new Date(t.completedAt).getTime()
            === dueAt(t).getTime()
        ).length;

    $('lateCount').textContent =
        tasks.filter(t =>
            t.completedAt &&
            new Date(t.completedAt) > dueAt(t)
        ).length;

    $('progressPending').textContent =
        tasks.filter(t => !t.completedAt).length;


    $('profileTaskCount').textContent =
        tasks.length;

    $('profileDoneCount').textContent =
        completed;

    $('profileScore').textContent =
        score + '%';


    /* TODAY'S TASKS */

    const overview = $('overviewTaskList');

    overview.innerHTML = '';

    const upcoming = todayTasks.slice(0,4);

    if (!upcoming.length) {

        overview.textContent =
            'No tasks scheduled for today. Add a task to get started.';
    }

    upcoming.forEach(task => {

        const row = document.createElement('div');

        row.className = 'compact-row';

        row.innerHTML = `

            <div>

                <strong>
                    ${escapeHTML(task.title)}
                </strong>

                <small>
                    ${escapeHTML(task.time)}
                    · ${escapeHTML(task.category)}
                </small>

            </div>

            <span class="pill ${
                task.completedAt
                ? 'done'
                : isOverdue(task)
                ? 'overdue'
                : ''
            }">
                ${taskStatus(task)}
            </span>
        `;

        overview.appendChild(row);

    });


    /* TASK HISTORY */

    const history = $('historyList');

    history.innerHTML = '';

    const finished = tasks
        .filter(t => t.completedAt)
        .sort((a,b) =>
            new Date(b.completedAt) -
            new Date(a.completedAt)
        )
        .slice(0,8);

    if (!finished.length) {

        history.textContent =
            'Complete a task to start building your history.';
    }

    finished.forEach(task => {

        const row = document.createElement('div');

        row.className = 'compact-row';

        row.innerHTML = `

            <div>

                <strong>
                    ${escapeHTML(task.title)}
                </strong>

                <small>
                    Completed ${fmt(task.completedAt)}
                </small>

            </div>

            <span class="pill done">
                ${
                    new Date(task.completedAt) < dueAt(task)
                    ? 'Early'
                    : 'Finished'
                }
            </span>
        `;

        history.appendChild(row);

    });

    renderDeadlines();
}


/* DEADLINE LIST */

function renderDeadlines() {

    const target = $('deadlineList');

    if (!target) return;

    target.innerHTML = '';

    const tasks = getData('tasks')
        .filter(t => !t.completedAt)
        .sort((a,b) => dueAt(a)-dueAt(b));

    if (!tasks.length) {

        target.textContent =
            'No upcoming deadlines.';

        return;
    }

    tasks.forEach(task => {

        const row = document.createElement('div');

        row.className = 'compact-row';

        row.innerHTML = `

            <div>

                <strong>
                    ${escapeHTML(task.title)}
                </strong>

                <small>
                    ${fmt(dueAt(task))}
                </small>

            </div>

            <span class="pill ${
                isOverdue(task) ? 'overdue' : ''
            }">
                ${isOverdue(task) ? 'Overdue' : 'Upcoming'}
            </span>

        `;

        target.appendChild(row);

    });

}


/* TASK ACTIONS */

function handleTaskAction(action, id) {

    const tasks = getData('tasks');

    const task = tasks.find(t => t.id === id);

    if (!task) return;


    if (action === 'complete') {

        task.completedAt = new Date().toISOString();

        task.notified = true;

        setData('tasks', tasks);

        toast('Task marked as complete.');

        renderAll();

    }


    else if (action === 'delete') {

        if (!confirm('Delete this task?')) return;

        setData(
            'tasks',
            tasks.filter(t => t.id !== id)
        );

        renderAll();

        toast('Task deleted.');

    }


    else if (action === 'edit') {

        $('taskTitle').value = task.title;

        $('taskDate').value = task.date;

        $('taskTime').value = task.time;

        $('taskCategory').value = task.category;

        editingTaskId = id;

        $('taskFormTitle').textContent = 'Edit task';

        $('taskSubmit').innerHTML =
            'Save changes →';

        $('cancelTaskEdit').classList.remove('hidden');

        showPage('tasks');

        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });

    }

}


/* ADD OR UPDATE TASK */

$('taskForm').addEventListener('submit', e => {

    e.preventDefault();

    const title = $('taskTitle').value.trim();

    const date = $('taskDate').value;

    const time = $('taskTime').value;

    const category = $('taskCategory').value;


    if (!title || !date || !time) {

        return toast(
            'Please complete all task fields.'
        );
    }


    if (
        dateTime(date,time).getTime() <= Date.now()
        && !editingTaskId
    ) {

        return toast(
            'Choose a future deadline.'
        );
    }


    const tasks = getData('tasks');


    if (editingTaskId) {

        const task = tasks.find(t =>
            t.id === editingTaskId
        );

        if (task) {

            Object.assign(task, {
                title,
                date,
                time,
                category,
                notified: false
            });

        }

    }

    else {

        tasks.push({

            id: makeId(),
            title,
            date,
            time,
            category,
            completedAt: null,
            notified: false

        });

    }


    setData('tasks', tasks);

    $('taskForm').reset();

    editingTaskId = null;

    $('taskFormTitle').textContent =
        'Create a task';

    $('taskSubmit').innerHTML =
        'Add task <span>＋</span>';

    $('cancelTaskEdit').classList.add('hidden');

    renderAll();

    toast('Task saved successfully.');

});


/* CANCEL TASK EDIT */

$('cancelTaskEdit').addEventListener('click', () => {

    $('taskForm').reset();

    editingTaskId = null;

    $('taskFormTitle').textContent =
        'Create a task';

    $('taskSubmit').textContent =
        'Add task';

    $('cancelTaskEdit').classList.add('hidden');

});


$('taskFilter').addEventListener('change', renderTasks);


/* ROUTINE MANAGER */

function renderRoutines() {

    const list = $('routineList');

    list.innerHTML = '';

    const routines = getData('routines')
        .sort((a,b) =>
            a.time.localeCompare(b.time)
        );

    if (!routines.length) {

        list.textContent =
            'Your routine is waiting to be planned.';

        return;
    }


    routines.forEach(item => {

        const row = document.createElement('div');

        row.className = 'routine-row';

        row.innerHTML = `

            <span class="routine-time">
                ${escapeHTML(item.time)}
            </span>

            <div>

                <strong>
                    ${escapeHTML(item.title)}
                </strong>

                <small>
                    ${escapeHTML(item.type)}
                    · ${item.duration} minutes
                </small>

            </div>

            <button class="small-btn danger"
                    data-id="${item.id}">
                Remove
            </button>

        `;


        row.querySelector('button')
            .addEventListener('click', () => {

                setData(
                    'routines',
                    getData('routines')
                    .filter(x => x.id !== item.id)
                );

                renderRoutines();

            });


        list.appendChild(row);

    });

}


$('routineForm').addEventListener('submit', e => {

    e.preventDefault();

    const title = $('routineTitle').value.trim();

    const time = $('routineTime').value;

    const duration =
        Number($('routineDuration').value);

    const type = $('routineType').value;


    if (
        !title ||
        !time ||
        !Number.isFinite(duration) ||
        duration < 5 ||
        duration > 600
    ) {

        return toast(
            'Enter valid routine details.'
        );
    }


    const items = getData('routines');

    items.push({

        id: makeId(),
        title,
        time,
        duration,
        type

    });

    setData('routines', items);

    $('routineForm').reset();

    $('routineDuration').value = 30;

    renderRoutines();

    toast('Routine item added.');

});


/* PROFILE UPDATE */

$('profileForm').addEventListener('submit', e => {

    e.preventDefault();

    const fullName =
        $('profileFullName').value.trim();

    if (!fullName) {

        return toast(
            'Display name cannot be empty.'
        );
    }


    updateUser({

        fullName,

        bio: $('profileBio').value.trim()

    });


    $('welcomeName').textContent =
        fullName.split(' ')[0];

    $('sideName').textContent = fullName;

    $('profileDisplayName').textContent =
        fullName;

    setAvatar($('sideAvatar'), currentUser);

    setAvatar($('topAvatar'), currentUser);

    setAvatar($('profileAvatar'), currentUser);

    toast('Profile updated.');

});


/* PROFILE PICTURE UPLOAD */

$('avatarFile').addEventListener('change', e => {

    const file = e.target.files[0];

    if (!file) return;


    if (
        !['image/png','image/jpeg','image/webp'].includes(file.type) ||
        file.size > 1024 * 1024
    ) {

        toast(
            'Choose a JPG, PNG or WEBP image under 1 MB.'
        );

        e.target.value = '';

        return;
    }


    const reader = new FileReader();

    reader.onload = () => {

        updateUser({
            avatar: reader.result
        });

        setAvatar($('sideAvatar'), currentUser);

        setAvatar($('topAvatar'), currentUser);

        setAvatar($('profileAvatar'), currentUser);

        toast('Profile picture updated.');

    };

    reader.readAsDataURL(file);

});


/* NOTEPAD */

function renderNotes() {

    const notes = getData('notes')
        .sort((a,b) => b.updatedAt - a.updatedAt);

    const list = $('notesList');

    list.innerHTML = '';

    if (!notes.length) {

        list.textContent =
            'No notes yet. Create your first note.';

    }


    notes.forEach(note => {

        const item = document.createElement('button');

        item.type = 'button';

        item.className =
            'note-file' +
            (note.id === activeNoteId ? ' active' : '');

        item.innerHTML = `

            <strong>
                ${escapeHTML(note.title || 'Untitled note')}
            </strong>

            <small>
                ${new Date(note.updatedAt).toLocaleDateString()}
            </small>

        `;

        item.addEventListener('click', () => {

            openNote(note.id);

        });

        list.appendChild(item);

    });

}


function openNote(id) {

    const note = getData('notes')
        .find(n => n.id === id);

    if (!note) return;

    activeNoteId = id;

    $('noteTitle').value = note.title;

    $('noteBody').value = note.body;

    renderNotes();

    $('noteStatus').textContent =
        'Selected note · saved locally';

}


function clearNote() {

    activeNoteId = null;

    $('noteTitle').value = '';

    $('noteBody').value = '';

    $('noteStatus').textContent =
        'New note · not saved yet';

    renderNotes();

}


$('newNoteBtn').addEventListener('click', clearNote);


/* SAVE NOTE */

$('saveNoteBtn').addEventListener('click', () => {

    const title =
        $('noteTitle').value.trim() || 'Untitled note';

    const body = $('noteBody').value;

    const notes = getData('notes');


    if (activeNoteId) {

        const note = notes.find(n =>
            n.id === activeNoteId
        );

        if (note) {

            Object.assign(note, {

                title,
                body,
                updatedAt: Date.now()

            });

        }

    }

    else {

        const note = {

            id: makeId(),
            title,
            body,
            updatedAt: Date.now()

        };

        notes.push(note);

        activeNoteId = note.id;

    }


    setData('notes', notes);

    renderNotes();

    $('noteStatus').textContent =
        'Saved just now';

    toast('Note saved.');

});


/* DELETE NOTE */

$('deleteNoteBtn').addEventListener('click', () => {

    if (!activeNoteId) {

        return clearNote();

    }

    if (!confirm('Delete this note?')) return;


    setData(
        'notes',
        getData('notes').filter(
            n => n.id !== activeNoteId
        )
    );

    clearNote();

    toast('Note deleted.');

});


/* REMINDERS */

function renderReminders() {

    const list = $('reminderList');

    list.innerHTML = '';

    const reminders = getData('reminders')
        .sort((a,b) =>
            new Date(a.when) - new Date(b.when)
        );

    if (!reminders.length) {

        list.textContent =
            'No reminders created yet.';

        return;
    }


    reminders.forEach(item => {

        const row = document.createElement('div');

        row.className = 'compact-row';

        row.innerHTML = `

            <div>

                <strong>
                    ${escapeHTML(item.title)}
                </strong>

                <small>
                    ${fmt(item.when)}
                </small>

            </div>

            <button class="small-btn danger">
                Delete
            </button>

        `;


        row.querySelector('button')
            .addEventListener('click', () => {

                setData(
                    'reminders',
                    getData('reminders')
                    .filter(r => r.id !== item.id)
                );

                renderReminders();

            });


        list.appendChild(row);

    });

}


/* ADD REMINDER */

$('reminderForm').addEventListener('submit', e => {

    e.preventDefault();

    const title =
        $('reminderTitle').value.trim();

    const date = $('reminderDate').value;

    const time = $('reminderTime').value;

    const when = dateTime(date,time);


    if (
        !title ||
        !date ||
        !time ||
        when.getTime() <= Date.now()
    ) {

        return toast(
            'Choose a future reminder date and time.'
        );
    }


    const reminders = getData('reminders');

    reminders.push({

        id: makeId(),
        title,
        when: when.toISOString(),
        notified: false

    });

    setData('reminders', reminders);

    $('reminderForm').reset();

    renderReminders();

    toast('Reminder saved.');

});


/* BROWSER NOTIFICATIONS */

$('enableNotifications').addEventListener('click', async () => {

    if (!('Notification' in window)) {

        return toast(
            'This browser does not support notifications.'
        );

    }

    const permission =
        await Notification.requestPermission();

    toast(
        permission === 'granted'
        ? 'Browser notifications enabled.'
        : 'Notifications were not enabled.'
    );

});


function notify(title, body) {

    if (
        'Notification' in window &&
        Notification.permission === 'granted'
    ) {

        new Notification(title, {
            body
        });

    }

    toast(body);

}


/* CHECK TASK DEADLINES */

function checkAlerts() {

    if (!currentUser) return;


    let tasks = getData('tasks');

    let reminders = getData('reminders');

    let changedTasks = false;

    let changedReminders = false;


    tasks.forEach(task => {

        if (
            !task.completedAt &&
            !task.notified &&
            dueAt(task).getTime() <= Date.now()
        ) {

            task.notified = true;

            changedTasks = true;

            notify(
                'NEXORA · Task overdue',
                `"${task.title}" has passed its deadline. Please review it.`
            );

        }

    });


    reminders.forEach(reminder => {

        if (
            !reminder.notified &&
            new Date(reminder.when).getTime() <= Date.now()
        ) {

            reminder.notified = true;

            changedReminders = true;

            notify(
                'NEXORA · Reminder',
                reminder.title
            );

        }

    });


    if (changedTasks) {
        setData('tasks', tasks);
    }

    if (changedReminders) {
        setData('reminders', reminders);
    }

    renderTasks();

    renderReminders();

}


/* RENDER ALL SECTIONS */

function renderAll() {

    renderTasks();

    renderRoutines();

    renderNotes();

    renderReminders();

}


/* REMEMBER LOGIN SESSION */

const savedSession =
    localStorage.getItem(SESSION_KEY);

if (savedSession) {

    currentUser = read(DB_KEY, [])
        .find(user => user.username === savedSession) || null;

    if (currentUser) {

        enterApp();

    } else {

        localStorage.removeItem(SESSION_KEY);

        switchAuth('register');

    }

} else {

    switchAuth('register');

}


/* CHECK EVERY 15 SECONDS WHILE PAGE IS OPEN */

setInterval(checkAlerts, 15000);
