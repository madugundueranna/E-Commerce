'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { Category } from '@/types';

export const productFormSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().min(1, 'Description is required'),
  shortDescription: z.string().optional(),
  category: z.string().min(1, 'Category is required'),
  brand: z.string().optional(),
  price: z.coerce.number().min(0, 'Price must be positive'),
  compareAtPrice: z.coerce.number().optional(),
  stock: z.coerce.number().min(0, 'Stock must be positive'),
  sku: z.string().optional(),
  lowStockThreshold: z.coerce.number().optional(),
});

export type ProductFormInput = z.input<typeof productFormSchema>;
export type ProductFormValues = z.output<typeof productFormSchema>;

interface ProductFormProps {
  categories: Category[];
  defaultValues?: Partial<ProductFormInput>;
  tags: string[];
  onTagsChange: (tags: string[]) => void;
  onSubmit: (values: ProductFormValues) => void;
  submitting?: boolean;
  submitLabel?: string;
}

export function ProductForm({
  categories,
  defaultValues,
  tags,
  onTagsChange,
  onSubmit,
  submitting,
  submitLabel = 'Save product',
}: ProductFormProps) {
  const [tagInput, setTagInput] = useState('');
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ProductFormInput, unknown, ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues,
  });

  const addTag = () => {
    const value = tagInput.trim();
    if (value && !tags.includes(value)) {
      onTagsChange([...tags, value]);
    }
    setTagInput('');
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <Card className="rounded-xl shadow-sm border">
        <CardHeader>
          <CardTitle className="text-base">Basic information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label>Name</Label>
            <Input {...register('name')} placeholder="Product name" />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Short description</Label>
            <Input {...register('shortDescription')} placeholder="One-line summary" />
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea {...register('description')} rows={4} placeholder="Full description" />
            {errors.description && (
              <p className="text-sm text-destructive">{errors.description.message}</p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select
                value={watch('category')}
                onValueChange={(v) => setValue('category', v)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.categoryId} value={c.categoryId}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.category && (
                <p className="text-sm text-destructive">{errors.category.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label>Brand</Label>
              <Input {...register('brand')} placeholder="Brand name" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-xl shadow-sm border">
        <CardHeader>
          <CardTitle className="text-base">Pricing & inventory</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Price (paise)</Label>
            <Input type="number" {...register('price')} />
            {errors.price && <p className="text-sm text-destructive">{errors.price.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Compare-at price (paise)</Label>
            <Input type="number" {...register('compareAtPrice')} />
          </div>
          <div className="space-y-1.5">
            <Label>Stock</Label>
            <Input type="number" {...register('stock')} />
            {errors.stock && <p className="text-sm text-destructive">{errors.stock.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Low stock threshold</Label>
            <Input type="number" {...register('lowStockThreshold')} />
          </div>
          <div className="space-y-1.5">
            <Label>SKU</Label>
            <Input {...register('sku')} placeholder="Optional SKU" />
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-xl shadow-sm border">
        <CardHeader>
          <CardTitle className="text-base">Tags</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs"
              >
                {tag}
                <button
                  type="button"
                  onClick={() => onTagsChange(tags.filter((t) => t !== tag))}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <Input
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addTag();
                }
              }}
              placeholder="Add a tag and press Enter"
            />
            <Button type="button" variant="outline" onClick={addTag}>
              Add
            </Button>
          </div>
        </CardContent>
      </Card>

      <Button type="submit" disabled={submitting}>
        {submitting ? 'Saving...' : submitLabel}
      </Button>
    </form>
  );
}
