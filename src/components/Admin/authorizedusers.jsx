import { createSignal, onMount, For, Show } from 'solid-js';
import styles from './authorizedusers.module.css';
import { authedAPI, createNotification } from '../../util/api';
import Loader from '../Loader/loader.jsx';

function AuthorizedUsers() {
  const [users, setUsers] = createSignal([]);
  const [loading, setLoading] = createSignal(true);
  const [addingUser, setAddingUser] = createSignal(false);
  const [robloxUsername, setRobloxUsername] = createSignal('');
  const [searchQuery, setSearchQuery] = createSignal('');

  const filteredUsers = () => {
    const query = searchQuery().toLowerCase().trim();
    if (!query) return users();

    return users().filter((user) => {
      const username = (user.robloxUsername || '').toLowerCase();
      const robloxId = (user.robloxId || '').toString();
      return username.includes(query) || robloxId.includes(query);
    });
  };

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await authedAPI('/admin/authorized-users', 'GET', null, true);
      if (res && res.users) {
        setUsers(res.users);
      }
    } catch (error) {
      console.error('Failed to fetch authorized users:', error);
    }
    setLoading(false);
  };

  const addUser = async (e) => {
    e.preventDefault();
    const username = robloxUsername().trim();

    if (!username) {
      createNotification('error', 'Please enter a Roblox username');
      return;
    }

    setAddingUser(true);
    try {
      const res = await authedAPI(
        '/admin/authorized-users/add',
        'POST',
        { robloxUsername: username },
        true
      );

      if (res && res.success) {
        createNotification('success', `Added ${username} to authorized list`);
        setRobloxUsername('');
        fetchUsers();
      }
    } catch (error) {
      console.error('Failed to add user:', error);
    }
    setAddingUser(false);
  };

  const removeUser = async (id, username) => {
    if (!confirm(`Remove ${username} from authorized list?`)) {
      return;
    }

    try {
      const res = await authedAPI(
        `/admin/authorized-users/${id}`,
        'DELETE',
        null,
        true
      );

      if (res && res.success) {
        createNotification('success', `Removed ${username}`);
        fetchUsers();
      }
    } catch (error) {
      console.error('Failed to remove user:', error);
    }
  };

  onMount(() => {
    fetchUsers();
  });

  return (
    <div class={styles.container}>
      <div class={styles.header}>
        <h1>Authorized Users</h1>
        <p class={styles.subtitle}>
          Users on this list can stay in bot servers without being blocked
        </p>
      </div>

      <div class={styles.addSection}>
        <form onSubmit={addUser} class={styles.addForm}>
          <input
            type="text"
            placeholder="Roblox Username"
            value={robloxUsername()}
            onInput={(e) => setRobloxUsername(e.target.value)}
            class={styles.input}
            disabled={addingUser()}
          />
          <button
            type="submit"
            class={styles.addButton}
            disabled={addingUser()}
          >
            {addingUser() ? 'Adding...' : 'Add User'}
          </button>
        </form>
      </div>

      <Show when={!loading() && users().length > 0}>
        <div class={styles.searchSection}>
          <input
            type="text"
            placeholder="Search by username or Roblox ID..."
            value={searchQuery()}
            onInput={(e) => setSearchQuery(e.target.value)}
            class={styles.searchInput}
          />
        </div>
      </Show>

      <Show when={loading()} fallback={null}>
        <Loader />
      </Show>

      <Show when={!loading()}>
        <Show
          when={users().length > 0}
          fallback={
            <div class={styles.empty}>
              <p>No authorized users yet</p>
            </div>
          }
        >
          <Show
            when={filteredUsers().length > 0}
            fallback={
              <div class={styles.empty}>
                <p>No users match your search</p>
              </div>
            }
          >
            <div class={styles.table}>
              <div class={styles.tableHeader}>
                <div>Roblox Username</div>
                <div>Roblox ID</div>
                <div>Added</div>
                <div>Actions</div>
              </div>
              <div class={styles.tableBody}>
                <For each={filteredUsers()}>
                  {(user) => (
                    <div class={styles.tableRow}>
                      <div class={styles.username}>{user.robloxUsername}</div>
                      <div class={styles.robloxId}>
                        {user.robloxId || 'N/A'}
                      </div>
                      <div class={styles.date}>
                        {new Date(user.addedAt).toLocaleDateString()}
                      </div>
                      <div class={styles.actions}>
                        <button
                          class={styles.removeButton}
                          onClick={() =>
                            removeUser(user.id, user.robloxUsername)
                          }
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  )}
                </For>
              </div>
            </div>
          </Show>
        </Show>
      </Show>
    </div>
  );
}

export default AuthorizedUsers;
