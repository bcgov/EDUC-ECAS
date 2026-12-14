<?php

namespace App\Exceptions;

use Throwable;
use App\Http\Controllers\Api\FileUploadController;
use GuzzleHttp\Exception\ClientException;
use Illuminate\Foundation\Exceptions\Handler as ExceptionHandler;
use Illuminate\Http\Exceptions\PostTooLargeException;
use Illuminate\Support\Facades\Log;

class Handler extends ExceptionHandler
{
    /**
     * A list of the exception types that are not reported.
     *
     * @var array
     */
    protected $dontReport = [
//        ClientException::class
    ];

    /**
     * A list of the inputs that are never flashed for validation exceptions.
     *
     * @var array
     */
    protected $dontFlash = [
        'password',
        'password_confirmation',
    ];

    /**
     * Report or log an exception.
     *
     * @param  \Throwable  $exception
     * @return void
     */
    public function report(Throwable $exception)
    {

        if ($exception instanceof ClientException) {
            Log::error($exception->getCode().': '.$exception->getMessage());
        }

        parent::report($exception);
    }

    /**
     * Render an exception into an HTTP response.
     *
     * @param  \Illuminate\Http\Request  $request
     * @param  \Throwable  $exception
     * @return \Illuminate\Http\Response
     */
    public function render($request, Throwable $exception)
    {
        // PHP discards bodies over post_max_size, so the upload never reaches validation
        if ($exception instanceof PostTooLargeException && $request->expectsJson()) {
            $message = 'File exceeds the ' . FileUploadController::MAX_FILE_SIZE_MB . ' MB limit.';
            return response()->json([
                'message'   => $message,
                'errors'    => ['file' => [$message]],
            ], 413);
        }

        return parent::render($request, $exception);
    }
}
