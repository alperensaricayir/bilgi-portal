import { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, useForm, router } from '@inertiajs/react'; // Added router
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogFooter,
    DialogDescription,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea'; // Assuming generic textarea fallback or standard HTML
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, Trash, Edit, ChevronRight, Folder } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export default function CategoriesIndex({ categories }) {
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState(null);

    const { data, setData, post, put, delete: destroy, processing, errors, reset, transform } = useForm({
        name: '',
        description: '',
        parent_id: 'none', // Use string 'none' for select compatibility
    });

    const openCreate = () => {
        setEditingCategory(null);
        reset();
        setData({
            name: '',
            description: '',
            parent_id: 'none',
        });
        setIsCreateOpen(true);
    };

    const openEdit = (category) => {
        setEditingCategory(category);
        setData({
            name: category.name,
            description: category.description || '',
            parent_id: category.parent_id ? String(category.parent_id) : 'none',
        });
        setIsCreateOpen(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        transform((data) => ({
            ...data,
            parent_id: data.parent_id === 'none' ? null : data.parent_id,
        }));

        if (editingCategory) {
            put(route('categories.update', editingCategory.id), {
                onSuccess: () => setIsCreateOpen(false),
            });
        } else {
            post(route('categories.store'), {
                onSuccess: () => setIsCreateOpen(false),
            });
        }
    };

    const handleDelete = (id) => {
        if (confirm('Are you sure you want to delete this category?')) {
            destroy(route('categories.destroy', id));
        }
    };

    const flattenCategories = (cats, prefix = '') => {
        let options = [];
        cats.forEach(cat => {
            options.push({ id: String(cat.id), name: prefix + cat.name });
            if (cat.children && cat.children.length > 0) {
                options = [...options, ...flattenCategories(cat.children, prefix + '-- ')];
            }
        });
        return options;
    };

    // Recursive component for category list
    const CategoryItem = ({ category, level = 0 }) => (
        <div className="border-b last:border-0 border-border py-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2" style={{ paddingLeft: `${level * 24}px` }}>
                    <Folder className="h-5 w-5 text-muted-foreground" />
                    <span className="font-medium">{category.name}</span>
                    {category.description && (
                        <span className="text-sm text-muted-foreground hidden md:inline-block">
                            - {category.description}
                        </span>
                    )}
                </div>
                <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(category)}>
                        <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => handleDelete(category.id)}>
                        <Trash className="h-4 w-4" />
                    </Button>
                </div>
            </div>
            {category.children && category.children.length > 0 && (
                <div className="mt-2">
                    {category.children.map(child => (
                        <CategoryItem key={child.id} category={child} level={level + 1} />
                    ))}
                </div>
            )}
        </div>
    );

    const breadcrumbs = [
        { title: 'Dashboard', href: route('dashboard') },
        { title: 'Categories', href: route('categories.index') },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Categories" />

            <div className="flex min-h-screen flex-col gap-4 p-4 lg:p-8">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Categories</h1>
                        <p className="text-muted-foreground">Manage your video and document categories.</p>
                    </div>
                    <Button onClick={openCreate}>
                        <Plus className="mr-2 h-4 w-4" />
                        Add Category
                    </Button>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>All Categories</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {categories.length === 0 ? (
                            <div className="text-center py-8 text-muted-foreground">
                                No categories found. Create one to get started.
                            </div>
                        ) : (
                            <div className="flex flex-col">
                                {categories.map(category => (
                                    <CategoryItem key={category.id} category={category} />
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{editingCategory ? 'Edit Category' : 'Create Category'}</DialogTitle>
                            <DialogDescription>
                                Add or edit a category to organize your content.
                            </DialogDescription>
                        </DialogHeader>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <Label htmlFor="name">Name</Label>
                                <Input
                                    id="name"
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    placeholder="e.g., Tutorials"
                                    required
                                />
                                {errors.name && <p className="text-sm text-destructive mt-1">{errors.name}</p>}
                            </div>

                            <div>
                                <Label htmlFor="description">Description</Label>
                                <Input
                                    id="description"
                                    value={data.description}
                                    onChange={(e) => setData('description', e.target.value)}
                                    placeholder="Optional description"
                                />
                                {errors.description && <p className="text-sm text-destructive mt-1">{errors.description}</p>}
                            </div>

                            <div>
                                <Label htmlFor="parent_id">Parent Category</Label>
                                <Select
                                    value={data.parent_id}
                                    onValueChange={(val) => setData('parent_id', val)}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select parent (optional)" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">None (Root Category)</SelectItem>
                                        {flattenCategories(categories).map((cat) => (
                                            <SelectItem key={cat.id} value={cat.id} disabled={editingCategory && cat.id === String(editingCategory.id)}>
                                                {cat.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {errors.parent_id && <p className="text-sm text-destructive mt-1">{errors.parent_id}</p>}
                            </div>

                            <DialogFooter>
                                <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>
                                    Cancel
                                </Button>
                                <Button type="submit" disabled={processing}>
                                    {editingCategory ? 'Update' : 'Create'}
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>
        </AppLayout>
    );
}
