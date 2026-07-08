'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { categoriesApi } from '@/lib/api/categoriesApi';
import { productsApi } from '@/lib/api/productsApi';
import { PageHeader } from '@/components/shared/PageHeader';
import { ProductForm, type ProductFormValues } from '@/components/products/ProductForm';
import type { ApiErrorShape } from '@/lib/api/client';

export default function NewProductPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [tags, setTags] = useState<string[]>([]);

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.list(),
  });

  const mutation = useMutation({
    mutationFn: (values: ProductFormValues) => {
      const formData = new FormData();
      formData.append('name', values.name);
      formData.append('description', values.description);
      formData.append('category', values.category);
      formData.append('price', String(values.price));
      formData.append('stock', String(values.stock));
      if (values.sku) formData.append('sku', values.sku);
      if (values.brand) formData.append('brand', values.brand);
      if (values.shortDescription)
        formData.append('shortDescription', values.shortDescription);
      if (values.compareAtPrice !== undefined)
        formData.append('compareAtPrice', String(values.compareAtPrice));
      if (values.lowStockThreshold !== undefined)
        formData.append('lowStockThreshold', String(values.lowStockThreshold));
      tags.forEach((tag) => formData.append('tags[]', tag));
      return productsApi.create(formData);
    },
    onSuccess: (data) => {
      toast.success('Product created');
      queryClient.invalidateQueries({ queryKey: ['products'] });
      router.push(`/products/${data.product.productId}`);
    },
    onError: (err: ApiErrorShape) => toast.error(err.message ?? 'Failed to create product'),
  });

  return (
    <div className="space-y-4 max-w-3xl">
      <PageHeader title="New product" description="Add a new product to your catalog" />
      <ProductForm
        categories={categoriesData?.categories ?? []}
        tags={tags}
        onTagsChange={setTags}
        onSubmit={(values) => mutation.mutate(values)}
        submitting={mutation.isPending}
        submitLabel="Create product"
      />
    </div>
  );
}
