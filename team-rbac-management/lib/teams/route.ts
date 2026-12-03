import { NextRequest, NextResponse } from "next/server";
export async function PATCH(request: NextRequest,context:{params:promise<{userId:string}>}) {
    try{
        const {userId} = await context.params;
        const CurrentUser = await getCurrentUser();
        if (!CurrentUser||!checkUserPermission(CurrentUser,Role.ADMIN)){ {
            return NextResponse.json(
                { message: "User not authenticated" },
                { status: 401 },
            );
        }
        if(userId==currentUser.id){
            return NextResponse.json(
                { message: "You cannot change your own team assignment" },
                { status: 403 },
            );
        }
        const {role} = await request.json();
        const validRoles = [Role.USER, Role.MANAGER];

        if(role&&!validRoles.includes(role)){
                return NextResponse.json(
                    { message: "Invalid role specified" },
                    { status: 400 },
                );
            }
            //update user team assigning to new team
            const updatedUser = await prisma.user.update({
                where: { id: userId },
                data: { role },
            include: {
                team: true,
            }
            });
            return NextResponse.json({ user: updatedUser });
        }
        return NextResponse.json(
            user:updatedUser,
            message:teanID?"user role updated successfully":"user unassigned from team",
            { status: 200 },
        );
    }catch{
        return NextResponse.json(
            { message: "Unable to update user information" },
            { status: 500 },
        );
    }
}
}
