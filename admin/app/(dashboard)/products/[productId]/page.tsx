'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Trash2 } from 'lucide-react';
import { categoriesApi } from '@/lib/api/categoriesApi';
import { productsApi } from '@/lib/api/productsApi';
import { PageHeader } from '@/components/shared/PageHeader';
import { ProductForm, type ProductFormValues } from '@/components/products/ProductForm';
import { ImageUploader } from '@/components/shared/ImageUploader';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { ApiErrorShape } from '@/lib/api/client';

export default function EditProductPage() {
  const { productId } = useParams<{ productId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [removingId, setRemovingId] = useState<string | null>(null);

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.list(),
  });

  const { data, isLoading } = useQuery({
    queryKey: ['product', productId],
    queryFn: () => productsApi.getById(productId),
  });

  const product = data?.product;
  const [tags, setTags] = useState<string[]>(product?.tags ?? []);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['product', productId] });
    queryClient.invalidateQueries({ queryKey: ['products'] });
  };

  const updateMutation = useMutation({
    mutationFn: (values: ProductFormValues) =>
      productsApi.update(productId, {
        name: values.name,
        description: values.description,
        shortDescription: values.shortDescription,
        category: values.category,
        brand: values.brand,
        price: values.price,
        compareAtPrice: values.compareAtPrice,
        stock: values.stock,
        sku: values.sku,
        lowStockThreshold: values.lowStockThreshold,
        tags,
      }),
    onSuccess: () => {
      toast.success('Product updated');
      invalidate();
    },
    onError: (err: ApiErrorShape) => toast.error(err.message ?? 'Failed to update product'),
  });

  const featuredMutation = useMutation({
    mutationFn: (isFeatured: boolean) => productsApi.update(productId, { isFeatured }),
    onMutate: async (isFeatured) => {
      await queryClient.cancelQueries({ queryKey: ['product', productId] });
      const previous = queryClient.getQueryData(['product', productId]);
      queryClient.setQueryData(['product', productId], (old: { product: typeof product } | undefined) =>
        old?.product ? { product: { ...old.product, isFeatured } } : old,
      );
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(['product', productId], context.previous);
      toast.error('Failed to update featured flag');
    },
    onSettled: invalidate,
  });

  const publishMutation = useMutation({
    mutationFn: (status: 'draft' | 'published') => productsApi.publish(productId, status),
    onSuccess: (res) => {
      toast.success(`Product ${res.status}`);
      invalidate();
    },
    onError: () => toast.error('Failed to change publish status'),
  });

  const uploadMutation = useMutation({
    mutationFn: (files: FileList) => {
      const formData = new FormData();
      Array.from(files).forEach((file) => formData.append('images', file));
      return productsApi.uploadImages(productId, formData);
    },
    onSuccess: () => {
      toast.success('Images uploaded');
      invalidate();
    },
    onError: () => toast.error('Failed to upload images'),
  });

  const deleteImageMutation = useMutation({
    mutationFn: (publicId: string) => productsApi.deleteImage(productId, publicId),
    onMutate: (publicId) => setRemovingId(publicId),
    onSuccess: () => {
      toast.success('Image removed');
      invalidate();
    },
    onError: () => toast.error('Failed to remove image'),
    onSettled: () => setRemovingId(null),
  });

  const deleteMutation = useMutation({
    mutationFn: () => productsApi.remove(productId),
    onSuccess: () => {
      toast.success('Product deleted');
      queryClient.invalidateQueries({ queryKey: ['products'] });
      router.push('/products');
    },
    onError: () => toast.error('Failed to delete product'),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!product) {
    return <p className="text-muted-foreground">Product not found.</p>;
  }

  return (
    <div className="space-y-4 max-w-3xl">
      <PageHeader
        title={product.name}
        description={`Slug: ${product.slug}`}
        actions={
          <ConfirmDialog
            trigger={
              <Button variant="destructive" size="sm">
                <Trash2 className="h-4 w-4" /> Delete
              </Button>
            }
            title="Delete product"
            description="This will soft-delete the product. This action can be reversed by support staff."
            confirmLabel="Delete"
            onConfirm={() => deleteMutation.mutateAsync()}
          />
        }
      />

      <Card className="rounded-xl shadow-sm border">
        <CardHeader>
          <CardTitle className="text-base">Images</CardTitle>
        </CardHeader>
        <CardContent>
          <ImageUploader
            images={product.images ?? []}
            uploading={uploadMutation.isPending}
            removingId={removingId}
            onUpload={(files) => uploadMutation.mutate(files)}
            onRemove={(publicId) => deleteImageMutation.mutate(publicId)}
          />
        </CardContent>
      </Card>

      <Card className="rounded-xl shadow-sm border">
        <CardContent className="flex flex-wrap items-center gap-8 py-4">
          <div className="flex items-center gap-2">
            <Switch
              checked={product.isFeatured ?? false}
              onCheckedChange={(v) => featuredMutation.mutate(v)}
              id="featured"
            />
            <Label htmlFor="featured">Featured</Label>
          </div>
          <div className="flex items-center gap-2">
            <Switch
              checked={product.status === 'published'}
              onCheckedChange={(v) => publishMutation.mutate(v ? 'published' : 'draft')}
              id="published"
            />
            <Label htmlFor="published">
              {product.status === 'published' ? 'Published' : 'Draft'}
            </Label>
          </div>
        </CardContent>
      </Card>

      <ProductForm
        categories={categoriesData?.categories ?? []}
        defaultValues={{
          name: product.name,
          description: product.description,
          shortDescription: product.shortDescription,
          category:
            typeof product.category === 'string'
              ? product.category
              : product.category?.categoryId,
          brand: product.brand,
          price: product.price,
          compareAtPrice: product.compareAtPrice,
          stock: product.stock,
          sku: product.sku,
          lowStockThreshold: product.lowStockThreshold,
        }}
        tags={tags}
        onTagsChange={setTags}
        onSubmit={(values) => updateMutation.mutate(values)}
        submitting={updateMutation.isPending}
        submitLabel="Save changes"
      />
    </div>
  );
}
