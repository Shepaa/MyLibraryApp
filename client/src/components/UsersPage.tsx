import { useState } from 'react';
import { api, UserInput } from '../api';
import type { User } from '../types';
import { Modal } from './Modal';
import { ConfirmDialog } from './ConfirmDialog';
import { UserForm } from './UserForm';
import { useToast } from '../toast/ToastContext';

interface Props {
  users: User[];
  onChanged: () => Promise<void>;
}

export function UsersPage({ users, onChanged }: Props) {
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [deleting, setDeleting] = useState<User | null>(null);

  async function handleCreate(data: Partial<UserInput>) {
    if (!data.name || !data.email || !data.password) {
      throw new Error('All fields are required');
    }
    await api.createUser(data as UserInput);
    toast.success(`Created user ${data.name}`);
    setCreating(false);
    await onChanged();
  }

  async function handleUpdate(data: Partial<UserInput>) {
    if (!editing) return;
    await api.updateUser(editing.id, data);
    toast.success(`Updated user ${data.name ?? editing.name}`);
    setEditing(null);
    await onChanged();
  }

  async function handleDelete() {
    if (!deleting) return;
    try {
      await api.deleteUser(deleting.id);
      toast.success(`Deleted ${deleting.name}`);
      setDeleting(null);
      await onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>Users</h2>
          <p className="muted">{users.length} registered</p>
        </div>
        <button className="btn-primary" onClick={() => setCreating(true)}>
          + New user
        </button>
      </div>

      {users.length === 0 ? (
        <div className="empty-state">
          <p>No users yet.</p>
        </div>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Joined</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>
                  <div className="user-cell">
                    <span className="avatar">{u.name.slice(0, 1).toUpperCase()}</span>
                    <span>{u.name}</span>
                  </div>
                </td>
                <td>{u.email}</td>
                <td className="muted">{new Date(u.createdAt).toLocaleDateString()}</td>
                <td className="row-actions">
                  <button className="btn-ghost" onClick={() => setEditing(u)}>
                    Edit
                  </button>
                  <button className="btn-danger-ghost" onClick={() => setDeleting(u)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <Modal open={creating} title="New user" onClose={() => setCreating(false)}>
        <UserForm
          onSubmit={handleCreate}
          onCancel={() => setCreating(false)}
          submitLabel="Create"
        />
      </Modal>

      <Modal
        open={Boolean(editing)}
        title={`Edit ${editing?.name ?? ''}`}
        onClose={() => setEditing(null)}
      >
        <UserForm
          initial={editing}
          onSubmit={handleUpdate}
          onCancel={() => setEditing(null)}
          submitLabel="Save changes"
        />
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete user"
        message={`Delete user ${deleting?.name ?? ''}? Their orders will remain in the system.`}
        confirmLabel="Delete"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
