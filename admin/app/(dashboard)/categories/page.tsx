'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';
import { categoriesApi } from '@/lib/api/categoriesApi';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { FormDialog } from '@/components/shared/FormDialog';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { EmptyState } from '@/components/shared/EmptyState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { Pencil, Trash2, Folder } from 'lucide-react';
import type { ApiErrorShape } from '@/lib/api/client';
import type { Category } from '@/types';

function flattenTree(nodes: Category[], depth = 0): Array<Category & { depth: number }> {
  return nodes.flatMap((node) => [
    { ...node, depth },
    ...(node.children?.length ? flattenTree(node.children, depth + 1) : []),
  ]);
}

const createSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  parent: z.string().optional(),
});
type CreateValues = z.infer<typeof createSchema>;

const editSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  isActive: z.boolean(),
});
type EditValues = z.infer<typeof editSchema>;

export default function CategoriesPage() {
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Category | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['categories-tree'],
    queryFn: () => categoriesApi.tree(),
  });

  const { data: flatData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.list(),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['categories-tree'] });
    queryClient.invalidateQueries({ queryKey: ['categories'] });
  };

  const createForm = useForm<CreateValues>({ resolver: zodResolver(createSchema) });
  const editForm = useForm<EditValues>({ resolver: zodResolver(editSchema) });

  const createMutation = useMutation({
    mutationFn: (values: CreateValues) =>
      categoriesApi.create({
        name: values.name,
        description: values.description,
        parent: values.parent === 'none' || !values.parent ? undefined : values.parent,
      }),
    onSuccess: () => {
      toast.success('Category created');
      invalidate();
      setCreateOpen(false);
      createForm.reset();
    },
    onError: (err: ApiErrorShape) => toast.error(err.message ?? 'Failed to create category'),
  });

  const updateMutation = useMutation({
    mutationFn: (values: EditValues) =>
      categoriesApi.update(editTarget!.categoryId, values),
    onSuccess: () => {
      toast.success('Category updated');
      invalidate();
      setEditTarget(null);
    },
    onError: (err: ApiErrorShape) => toast.error(err.message ?? 'Failed to update category'),
  });

  const deleteMutation = useMutation({
    mutationFn: (categoryId: string) => categoriesApi.remove(categoryId),
    onSuccess: () => {
      toast.success('Category deleted');
      invalidate();
    },
    onError: (err: ApiErrorShape) =>
      toast.error(err.message ?? 'Cannot delete category with linked products'),
  });

  const openEdit = (category: Category) => {
    setEditTarget(category);
    editForm.reset({
      name: category.name,
      description: category.description ?? '',
      isActive: category.isActive,
    });
  };

  const flatCategories = flatData?.categories ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Categories"
        description="Organize your product catalog into categories"
        actions={
          <FormDialog
            trigger={
              <Button>
                <Plus className="h-4 w-4" /> New category
              </Button>
            }
            title="Create category"
            open={createOpen}
            onOpenChange={setCreateOpen}
          >
            <form
              className="space-y-4"
              onSubmit={createForm.handleSubmit((values) => createMutation.mutate(values))}
            >
              <div className="space-y-1.5">
                <Label>Name</Label>
                <Input {...createForm.register('name')} />
                {createForm.formState.errors.name && (
                  <p className="text-sm text-destructive">
                    {createForm.formState.errors.name.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label>Description</Label>
                <Textarea {...createForm.register('description')} rows={3} />
              </div>
              <div className="space-y-1.5">
                <Label>Parent category</Label>
                <Select
                  value={createForm.watch('parent') ?? 'none'}
                  onValueChange={(v) => createForm.setValue('parent', v)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="None (root category)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None (root category)</SelectItem>
                    {flatCategories.map((c) => (
                      <SelectItem key={c.categoryId} value={c.categoryId}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" className="w-full" disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Creating...' : 'Create category'}
              </Button>
            </form>
          </FormDialog>
        }
      />

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : !data?.categories.length ? (
        <EmptyState title="No categories yet" description="Create your first category to get started." />
      ) : (
        <div className="rounded-xl border shadow-sm bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Slug</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {flattenTree(data.categories).map((category) => (
                <TableRow key={category.categoryId}>
                  <TableCell>
                    <div
                      className="flex items-center gap-2"
                      style={{ paddingLeft: category.depth * 20 }}
                    >
                      <Folder className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span className="font-medium">{category.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{category.slug}</TableCell>
                  <TableCell className="max-w-xs truncate text-muted-foreground">
                    {category.description || '—'}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={category.isActive} />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => openEdit(category)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <ConfirmDialog
                        trigger={
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        }
                        title="Delete category"
                        description={`Delete "${category.name}"? This cannot be undone. Categories with linked products cannot be deleted.`}
                        confirmLabel="Delete"
                        onConfirm={() => deleteMutation.mutateAsync(category.categoryId)}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <FormDialog
        title="Edit category"
        open={!!editTarget}
        onOpenChange={(open) => !open && setEditTarget(null)}
      >
        <form
          className="space-y-4"
          onSubmit={editForm.handleSubmit((values) => updateMutation.mutate(values))}
        >
          <div className="space-y-1.5">
            <Label>Name</Label>
            <Input {...editForm.register('name')} />
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea {...editForm.register('description')} rows={3} />
          </div>
          <div className="flex items-center gap-2">
            <Switch
              checked={editForm.watch('isActive')}
              onCheckedChange={(v) => editForm.setValue('isActive', v)}
              id="cat-active"
            />
            <Label htmlFor="cat-active">Active</Label>
          </div>
          <Button type="submit" className="w-full" disabled={updateMutation.isPending}>
            {updateMutation.isPending ? 'Saving...' : 'Save changes'}
          </Button>
        </form>
      </FormDialog>
    </div>
  );
}
