'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ColumnDef } from '@tanstack/react-table';
import { Pencil } from 'lucide-react';
import { usersApi } from '@/lib/api/usersApi';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTable } from '@/components/shared/DataTable';
import { PaginationControls } from '@/components/shared/PaginationControls';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { SearchInput } from '@/components/shared/SearchInput';
import { FilterBar } from '@/components/shared/FilterBar';
import { FormDialog } from '@/components/shared/FormDialog';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { ApiErrorShape } from '@/lib/api/client';
import type { Role, User } from '@/types';

export default function UsersPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [editTarget, setEditTarget] = useState<User | null>(null);
  const [pendingRole, setPendingRole] = useState<Role>('user');
  const [pendingActive, setPendingActive] = useState(true);
  const limit = 10;

  const { data, isLoading } = useQuery({
    queryKey: ['users', { page, search }],
    queryFn: () => usersApi.list({ page, limit, search: search || undefined }),
  });

  const updateMutation = useMutation({
    mutationFn: ({
      userId,
      payload,
    }: {
      userId: string;
      payload: Partial<{ role: Role; isActive: boolean }>;
    }) => usersApi.update(userId, payload),
    onSuccess: () => {
      toast.success('User updated');
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setEditTarget(null);
    },
    onError: (err: ApiErrorShape) => toast.error(err.message ?? 'Failed to update user'),
  });

  const openEdit = (user: User) => {
    setEditTarget(user);
    setPendingRole(user.role);
    setPendingActive(user.isActive);
  };

  const columns: ColumnDef<User, unknown>[] = [
    { accessorKey: 'userId', header: 'User ID' },
    { accessorKey: 'name', header: 'Name' },
    { accessorKey: 'email', header: 'Email' },
    { header: 'Phone', cell: ({ row }) => row.original.phone ?? '-' },
    { header: 'Role', cell: ({ row }) => <StatusBadge status={row.original.role} /> },
    { header: 'Active', cell: ({ row }) => <StatusBadge status={row.original.isActive} /> },
    {
      header: 'Joined',
      cell: ({ row }) =>
        row.original.createdAt ? new Date(row.original.createdAt).toLocaleDateString() : '-',
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <Button variant="ghost" size="icon" onClick={() => openEdit(row.original)}>
          <Pencil className="h-4 w-4" />
        </Button>
      ),
    },
  ];

  const hasChanges =
    editTarget && (pendingRole !== editTarget.role || pendingActive !== editTarget.isActive);

  return (
    <div className="space-y-4">
      <PageHeader title="Users" description="Manage customer and admin accounts" />

      <FilterBar>
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search users"
        />
      </FilterBar>

      <DataTable
        columns={columns}
        data={data?.users ?? []}
        isLoading={isLoading}
        emptyMessage="No users found"
      />

      {data?.pagination && (
        <PaginationControls
          page={data.pagination.page}
          totalPages={data.pagination.totalPages}
          total={data.pagination.total}
          limit={data.pagination.limit}
          onPageChange={setPage}
        />
      )}

      <FormDialog
        title="Edit user"
        description={editTarget ? `${editTarget.name} (${editTarget.email})` : undefined}
        open={!!editTarget}
        onOpenChange={(open) => !open && setEditTarget(null)}
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Role</Label>
            <Select value={pendingRole} onValueChange={(v) => setPendingRole(v as Role)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="user">User</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Switch checked={pendingActive} onCheckedChange={setPendingActive} id="user-active" />
            <Label htmlFor="user-active">Active</Label>
          </div>
          <ConfirmDialog
            trigger={
              <Button className="w-full" disabled={!hasChanges}>
                Save changes
              </Button>
            }
            title="Confirm user changes"
            description="Changing a user's role or active status affects their access immediately."
            confirmLabel="Save changes"
            destructive={false}
            onConfirm={() =>
              editTarget &&
              updateMutation.mutateAsync({
                userId: editTarget.userId,
                payload: { role: pendingRole, isActive: pendingActive },
              })
            }
          />
        </div>
      </FormDialog>
    </div>
  );
}
