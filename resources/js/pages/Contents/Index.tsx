import AppLayout from '@/layouts/app-layout';
import { Head, Link, router } from '@inertiajs/react';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FileText, PlayCircle, Eye, Trash, Upload } from 'lucide-react';

export default function ContentsIndex({ contents }) {

    // Simple pagination handler
    const handlePageChange = (url) => {
        if (url) router.get(url);
    };

    return (
        <AppLayout breadcrumbs={[
            { title: 'Dashboard', href: route('dashboard') },
            { title: 'Contents', href: '#' },
        ]}>
            <Head title="Contents" />

            <div className="flex min-h-screen flex-col gap-4 p-4 lg:p-8">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Contents</h1>
                        <p className="text-muted-foreground">Browse all videos and documents.</p>
                    </div>
                    <Link href={route('contents.create')}>
                        <Button>
                            <Upload className="mr-2 h-4 w-4" />
                            Upload Content
                        </Button>
                    </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {contents.data.length === 0 ? (
                        <div className="col-span-full text-center py-12 text-muted-foreground bg-muted/10 rounded-lg border border-dashed">
                            <p>No content found.</p>
                        </div>
                    ) : (
                        contents.data.map((content) => (
                            <Card key={content.id} className="overflow-hidden flex flex-col hover:shadow-lg transition-shadow">
                                <Link href={route('contents.show', content.id)} className="block relative group cursor-pointer flex-1">
                                    <div className="w-full aspect-video bg-muted relative flex items-center justify-center overflow-hidden">
                                        {content.type === 'video' ? (
                                            content.cover_image_path ? (
                                                <img
                                                    src={`/storage/${content.cover_image_path}`}
                                                    alt={content.title}
                                                    className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-300"
                                                />
                                            ) : (
                                                <div className="w-full h-full bg-slate-900 flex items-center justify-center">
                                                    <PlayCircle className="h-12 w-12 text-white/50 group-hover:text-white transition-colors" />
                                                </div>
                                            )
                                        ) : (
                                            <div className="flex flex-col items-center justify-center h-full text-muted-foreground bg-slate-100 dark:bg-slate-800">
                                                <FileText className="h-16 w-16 mb-2" />
                                                <span className="uppercase text-xs font-bold tracking-wider opacity-70">Document</span>
                                            </div>
                                        )}

                                        {/* Overlay Type Icon if Image exists */}
                                        {content.type === 'video' && content.cover_image_path && (
                                            <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/10 transition-colors">
                                                <PlayCircle className="h-12 w-12 text-white drop-shadow-md" />
                                            </div>
                                        )}

                                        <div className="absolute top-2 right-2">
                                            {content.visibility === 'private' && <Badge variant="destructive">Private</Badge>}
                                            {content.visibility === 'shared' && <Badge variant="secondary">Shared</Badge>}
                                        </div>
                                    </div>
                                    <CardContent className="p-4 pt-4">
                                        <div className="flex items-start justify-between">
                                            <div>
                                                <h3 className="font-semibold truncate line-clamp-1" title={content.title}>{content.title}</h3>
                                                <p className="text-xs text-muted-foreground mt-1">
                                                    {content.category?.name} • {new Date(content.created_at).toLocaleDateString()}
                                                </p>
                                                <p className="text-xs text-muted-foreground mt-0.5">
                                                    by {content.user?.name}
                                                </p>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Link>
                            </Card>
                        ))
                    )}
                </div>

                {/* Pagination */}
                {contents.data.length > 0 && (
                    <div className="flex justify-center mt-8 gap-2">
                        {contents.links.map((link, i) => (
                            <Button
                                key={i}
                                variant={link.active ? 'default' : 'outline'}
                                size="sm"
                                disabled={!link.url}
                                onClick={() => handlePageChange(link.url)}
                                dangerouslySetInnerHTML={{ __html: link.label }}
                            />
                        ))}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
