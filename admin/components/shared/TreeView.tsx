'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight, Folder, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StatusBadge } from './StatusBadge';
import type { Category } from '@/types';

export function TreeView({
  nodes,
  onEdit,
  onDelete,
  depth = 0,
}: {
  nodes: Category[];
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
  depth?: number;
}) {
  return (
    <div className="space-y-1">
      {nodes.map((node) => (
        <TreeNode key={node.categoryId} node={node} onEdit={onEdit} onDelete={onDelete} depth={depth} />
      ))}
    </div>
  );
}

function TreeNode({
  node,
  onEdit,
  onDelete,
  depth,
}: {
  node: Category;
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
  depth: number;
}) {
  const [open, setOpen] = useState(true);
  const hasChildren = !!node.children?.length;

  return (
    <div>
      <div
        className="flex items-center justify-between gap-2 rounded-lg px-2 py-2 hover:bg-muted group"
        style={{ paddingLeft: depth * 20 + 8 }}
      >
        <div className="flex items-center gap-2 min-w-0">
          {hasChildren ? (
            <button onClick={() => setOpen((o) => !o)} className="text-muted-foreground">
              {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </button>
          ) : (
            <span className="w-4" />
          )}
          <Folder className="h-4 w-4 text-muted-foreground shrink-0" />
          <span className="font-medium truncate">{node.name}</span>
          <StatusBadge status={node.isActive} />
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onEdit(node)}>
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onDelete(node)}>
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
      {hasChildren && open && (
        <TreeView nodes={node.children!} onEdit={onEdit} onDelete={onDelete} depth={depth + 1} />
      )}
    </div>
  );
}
