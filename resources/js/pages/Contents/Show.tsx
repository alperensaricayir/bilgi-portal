import AppLayout from '@/layouts/app-layout';
import { Head, Link, router } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Download, ArrowLeft, Trash, FileText } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

export default function ContentsShow({ content, canEdit }) {

    const handleDelete = () => {
        if (confirm('Are you sure you want to delete this content?')) {
            router.delete(route('contents.destroy', content.id));
        }
    };

    const isVideo = content.type === 'video';

    return (
        <AppLayout breadcrumbs={[
            { title: 'Dashboard', href: route('dashboard') },
            { title: 'Contents', href: route('contents.index') },
            { title: content.title, href: '#' },
        ]}>
            <Head title={content.title} />

            <div className="py-8 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="mb-6 flex items-center justify-between">
                    <Link href={route('contents.index')}>
                        <Button variant="ghost" size="sm" className="gap-2">
                            <ArrowLeft className="h-4 w-4" />
                            Back to Browse
                        </Button>
                    </Link>
                    {canEdit && (
                        <Button variant="destructive" size="sm" onClick={handleDelete} className="gap-2">
                            <Trash className="h-4 w-4" />
                            Delete Content
                        </Button>
                    )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 space-y-6">
                        {/* Player / Preview */}
                        <Card className="overflow-hidden bg-black/5 dark:bg-black/20 border-0 shadow-none">
                            <CardContent className="p-0">
                                {isVideo ? (
                                    <div className="aspect-video w-full bg-black">
                                        <video
                                            controls
                                            className="w-full h-full"
                                            poster={content.cover_image_path ? `/storage/${content.cover_image_path}` : undefined}
                                        >
                                            <source src={`/storage/${content.file_path}`} type="video/mp4" />
                                            Your browser does not support the video tag.
                                        </video>
                                    </div>
                                ) : (
                                    <div className="aspect-[4/3] w-full flex flex-col items-center justify-center bg-slate-100 dark:bg-slate-800 text-muted-foreground p-8">
                                        <FileText className="h-24 w-24 mb-4" />
                                        <p className="text-lg font-medium">Document Preview Not Available</p>
                                        <Button className="mt-4 gap-2" asChild>
                                            <a href={`/storage/${content.file_path}`} download target="_blank" rel="noreferrer">
                                                <Download className="h-4 w-4" />
                                                Download Document
                                            </a>
                                        </Button>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        <div className="bg-card rounded-lg border p-6 shadow-sm">
                            <div className="flex items-start justify-between">
                                <div>
                                    <h1 className="text-2xl font-bold">{content.title}</h1>
                                    <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
                                        <Badge variant="outline">{content.category?.name}</Badge>
                                        <span>•</span>
                                        <span>Uploaded by {content.user?.name}</span>
                                        <span>•</span>
                                        <span>{new Date(content.created_at).toLocaleDateString()}</span>
                                        <Badge className="ml-2" variant={content.visibility === 'public' ? 'default' : 'secondary'}>
                                            {content.visibility}
                                        </Badge>
                                    </div>
                                </div>
                            </div>

                            <Separator className="my-6" />

                            <div className="prose dark:prose-invert max-w-none">
                                <h3 className="text-lg font-semibold mb-2">Description</h3>
                                <p className="whitespace-pre-wrap text-muted-foreground">
                                    {content.description || 'No description provided.'}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-6">
                        {/* Sidebar info could go here, e.g. related videos */}
                        <Card>
                            <CardHeader>
                                <CardTitle>File Details</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Type</span>
                                    <span className="font-medium capitalize">{content.type}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Visibility</span>
                                    <span className="font-medium capitalize">{content.visibility}</span>
                                </div>
                                <div className="pt-4">
                                    <Button className="w-full gap-2" variant="outline" asChild>
                                        <a href={`/storage/${content.file_path}`} download>
                                            <Download className="h-4 w-4" />
                                            Download File
                                        </a>
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
