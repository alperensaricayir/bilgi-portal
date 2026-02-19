import { Head, useForm } from '@inertiajs/react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useChunkedUpload } from '@/hooks/use-chunked-upload';
import AppLayout from '@/layouts/app-layout';

interface Category {
    id: number;
    name: string;
}

interface User {
    id: number;
    name: string;
    email: string;
}

interface Props {
    categories: Category[];
    users: User[];
}

export default function ContentsCreate({ categories, users }: Props) {
    const {
        data,
        setData,
        post,
        processing,
        errors,
        progress: inertiaProgress,
    } = useForm({
        title: '',
        description: '',
        category_id: '',
        type: 'video' as 'video' | 'document',
        file: null as File | null,
        file_path: null as string | null, // For chunked uploads
        cover_image: null as File | null,
        visibility: 'public' as 'public' | 'private' | 'shared',
        shared_users: [] as number[],
    });

    const { progress: chunkProgress, uploadFile } = useChunkedUpload();
    const [selectedFile, setSelectedFile] = useState<File | null>(null);

    const handleFileChange = (
        e: React.ChangeEvent<HTMLInputElement>,
        field: 'file' | 'cover_image',
    ) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (field === 'file') {
            setSelectedFile(file);
            setData(field, file);
        } else {
            setData('cover_image', file);
        }
    };

    const handleSharedUserToggle = (userId: number) => {
        const current = data.shared_users;
        if (current.includes(userId)) {
            setData(
                'shared_users',
                current.filter((id) => id !== userId),
            );
        } else {
            setData('shared_users', [...current, userId]);
        }
    };

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();

        // For video files over 10MB, use chunked upload
        const shouldUseChunkedUpload =
            data.type === 'video' &&
            selectedFile &&
            selectedFile.size > 10 * 1024 * 1024;

        if (shouldUseChunkedUpload && selectedFile) {
            try {
                console.log('Starting chunked upload...');

                // Upload file in chunks
                const result = await uploadFile(
                    selectedFile,
                    route('upload.chunk'),
                    {},
                    {
                        chunkSize: 2 * 1024 * 1024, // 2MB chunks for better compatibility
                    },
                );

                console.log(
                    'Chunked upload completed, submitting form...',
                    result,
                );

                // Prepare data for submission
                const submitData = {
                    ...data,
                    file_path: result.path,
                    file: null, // Remove file from submission
                };

                console.log('Submitting data:', submitData);

                // Submit form - first parameter is URL, second is data, third is options
                post(route('contents.store'), submitData, {
                    preserveScroll: true,
                    onSuccess: () => {
                        console.log('Form submitted successfully!');
                    },
                    onError: (errors) => {
                        console.error('Form submission errors:', errors);
                    },
                });
            } catch (error) {
                console.error('Upload failed:', error);
                alert(
                    'Upload failed: ' +
                        (error instanceof Error
                            ? error.message
                            : 'Unknown error'),
                );
            }
        } else {
            // Regular upload for small files or documents
            console.log('Using regular upload...');
            post(route('contents.store'));
        }
    };

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Dashboard', href: route('dashboard') },
                { title: 'Contents', href: route('contents.index') },
                { title: 'Upload', href: '#' },
            ]}
        >
            <Head title="Upload Content" />

            <div className="py-12">
                <div className="mx-auto max-w-3xl sm:px-6 lg:px-8">
                    <Card>
                        <CardHeader>
                            <CardTitle>Upload New Content</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={submit} className="space-y-6">
                                <div>
                                    <Label htmlFor="type">Content Type</Label>
                                    <div className="mt-2 flex gap-4">
                                        <div className="flex items-center space-x-2">
                                            <input
                                                type="radio"
                                                id="type-video"
                                                name="type"
                                                value="video"
                                                className="h-4 w-4 accent-primary"
                                                checked={data.type === 'video'}
                                                onChange={(e) =>
                                                    setData(
                                                        'type',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                            <Label
                                                htmlFor="type-video"
                                                className="font-normal"
                                            >
                                                Video
                                            </Label>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <input
                                                type="radio"
                                                id="type-document"
                                                name="type"
                                                value="document"
                                                className="h-4 w-4 accent-primary"
                                                checked={
                                                    data.type === 'document'
                                                }
                                                onChange={(e) =>
                                                    setData(
                                                        'type',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                            <Label
                                                htmlFor="type-document"
                                                className="font-normal"
                                            >
                                                Document
                                            </Label>
                                        </div>
                                    </div>
                                    {errors.type && (
                                        <p className="mt-1 text-sm text-destructive">
                                            {errors.type}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <Label htmlFor="title">Title</Label>
                                    <Input
                                        id="title"
                                        value={data.title}
                                        onChange={(e) =>
                                            setData('title', e.target.value)
                                        }
                                        required
                                    />
                                    {errors.title && (
                                        <p className="mt-1 text-sm text-destructive">
                                            {errors.title}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <Label htmlFor="description">
                                        Description
                                    </Label>
                                    <Textarea
                                        id="description"
                                        value={data.description}
                                        onChange={(e) =>
                                            setData(
                                                'description',
                                                e.target.value,
                                            )
                                        }
                                    />
                                    {errors.description && (
                                        <p className="mt-1 text-sm text-destructive">
                                            {errors.description}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <Label htmlFor="category">Category</Label>
                                    <Select
                                        value={data.category_id}
                                        onValueChange={(val) =>
                                            setData('category_id', val)
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select a category" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {categories.map((cat) => (
                                                <SelectItem
                                                    key={cat.id}
                                                    value={String(cat.id)}
                                                >
                                                    {cat.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {errors.category_id && (
                                        <p className="mt-1 text-sm text-destructive">
                                            {errors.category_id}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <Label htmlFor="file">
                                        File ({data.type})
                                    </Label>
                                    <Input
                                        id="file"
                                        type="file"
                                        onChange={(e) =>
                                            handleFileChange(e, 'file')
                                        }
                                        accept={
                                            data.type === 'video'
                                                ? 'video/*'
                                                : '.pdf,.doc,.docx,.xls,.xlsx,.zip,.rar,.sql'
                                        }
                                        required
                                        className="cursor-pointer"
                                    />
                                    {(chunkProgress > 0 || inertiaProgress) && (
                                        <div className="mt-4 w-full space-y-1">
                                            <div className="flex justify-between text-sm text-muted-foreground">
                                                <span>Uploading...</span>
                                                <span>
                                                    {chunkProgress > 0
                                                        ? `${chunkProgress}%`
                                                        : inertiaProgress?.percentage
                                                          ? `${inertiaProgress.percentage}%`
                                                          : '0%'}
                                                </span>
                                            </div>
                                            <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                                                <div
                                                    className="h-full bg-primary transition-all duration-300 ease-in-out"
                                                    style={{
                                                        width: `${
                                                            chunkProgress > 0
                                                                ? chunkProgress
                                                                : inertiaProgress?.percentage ||
                                                                  0
                                                        }%`,
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    )}
                                    {errors.file && (
                                        <p className="mt-1 text-sm text-destructive">
                                            {errors.file}
                                        </p>
                                    )}
                                </div>

                                {data.type === 'video' && (
                                    <div>
                                        <Label htmlFor="cover_image">
                                            Cover Image (Optional)
                                        </Label>
                                        <Input
                                            id="cover_image"
                                            type="file"
                                            onChange={(e) =>
                                                handleFileChange(
                                                    e,
                                                    'cover_image',
                                                )
                                            }
                                            accept="image/*"
                                            className="cursor-pointer"
                                        />
                                        <p className="mt-1 text-xs text-muted-foreground">
                                            If not uploaded, a thumbnail will be
                                            auto-generated from the video.
                                        </p>
                                        {errors.cover_image && (
                                            <p className="mt-1 text-sm text-destructive">
                                                {errors.cover_image}
                                            </p>
                                        )}
                                    </div>
                                )}

                                <div>
                                    <Label htmlFor="visibility">
                                        Visibility
                                    </Label>
                                    <Select
                                        value={data.visibility}
                                        onValueChange={(val) =>
                                            setData(
                                                'visibility',
                                                val as
                                                    | 'public'
                                                    | 'private'
                                                    | 'shared',
                                            )
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="public">
                                                Public (Everyone)
                                            </SelectItem>
                                            <SelectItem value="private">
                                                Private (Only Me)
                                            </SelectItem>
                                            <SelectItem value="shared">
                                                Shared (Specific Users)
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                    {errors.visibility && (
                                        <p className="mt-1 text-sm text-destructive">
                                            {errors.visibility}
                                        </p>
                                    )}
                                </div>

                                {data.visibility === 'shared' && (
                                    <div className="rounded-md border bg-muted/50 p-4">
                                        <Label className="mb-2 block">
                                            Select Users
                                        </Label>
                                        <div className="max-h-48 space-y-2 overflow-y-auto">
                                            {users.length === 0 ? (
                                                <p className="text-sm text-muted-foreground">
                                                    No other users found.
                                                </p>
                                            ) : (
                                                users.map((user) => (
                                                    <div
                                                        key={user.id}
                                                        className="flex items-center space-x-2"
                                                    >
                                                        <Checkbox
                                                            id={`user-${user.id}`}
                                                            checked={data.shared_users.includes(
                                                                user.id,
                                                            )}
                                                            onCheckedChange={() =>
                                                                handleSharedUserToggle(
                                                                    user.id,
                                                                )
                                                            }
                                                        />
                                                        <Label
                                                            htmlFor={`user-${user.id}`}
                                                            className="cursor-pointer font-normal"
                                                        >
                                                            {user.name} (
                                                            {user.email})
                                                        </Label>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                        {errors.shared_users && (
                                            <p className="mt-1 text-sm text-destructive">
                                                {errors.shared_users}
                                            </p>
                                        )}
                                    </div>
                                )}

                                <div className="flex items-center justify-end">
                                    <Button
                                        type="submit"
                                        disabled={
                                            processing || chunkProgress > 0
                                        }
                                    >
                                        {processing || chunkProgress > 0
                                            ? chunkProgress > 0 &&
                                              chunkProgress < 100
                                                ? `Uploading... ${chunkProgress}%`
                                                : 'Uploading...'
                                            : 'Upload Content'}
                                    </Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}
